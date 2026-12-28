-- New Year's Eve bookings: show the price breakdown in the emails and give both the owner notification and the
-- guest acknowledgement a New Year's Eve header. Regular bookings keep the normal template.
-- Bookings are saved even if this is never run; it only changes how the emails look.
--
-- The header photo (public/email/nye-header.jpg) is loaded from the live website, so it shows once the site is deployed.
-- Paste into Supabase > SQL Editor > Run (safe to re-run). Requires update-booking-table.sql to have been run already.

alter table public.bookings add column if not exists table_selections text;
alter table public.bookings drop constraint if exists bookings_table_selections_check;
alter table public.bookings add constraint bookings_table_selections_check check (table_selections is null or char_length(table_selections) <= 300);

-- The normal email frame with a New Year's Eve header.
create or replace function public.email_shell_nye(preheader text, inner_html text) returns text language sql immutable as $f$
  select '<!doctype html><html><body style="margin:0;padding:0;background:#F6F1E6">'
  || '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' || preheader || '</div>'
  || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F1E6"><tr><td align="center" style="padding:24px 12px">'
  || '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;border:1px solid #C7A24A;border-radius:18px;overflow:hidden;background:#ffffff">'
  || '<tr><td style="background:#0A211D;padding:30px 32px 20px;text-align:center">'
  || '<div style="font-family:Georgia,''Times New Roman'',serif;font-size:26px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;color:#F6F1E6">The Indian Table</div>'
  || '<div style="margin-top:14px;color:#D6AF5C;font-size:12px;letter-spacing:3px">&#10022; NEW YEAR''S EVE &#10022;</div>'
  || '<div style="margin-top:6px;font-family:Georgia,''Times New Roman'',serif;font-size:22px;color:#F3D68F">The Last Feast of 2026</div></td></tr>'
  || '<tr><td style="padding:0;font-size:0;line-height:0;background:#0A211D;border-bottom:3px solid #D6AF5C"><img src="https://www.theindiantablepreston.co.uk/email/nye-header.jpg" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0" /></td></tr>'
  || '<tr><td style="padding:34px 32px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#202421">' || inner_html || '</td></tr>'
  || '<tr><td style="background:#12382E;padding:22px 32px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#F6F1E6">'
  || '350 Higher Walton Road, Preston, PR5 4HU &nbsp;&#9670;&nbsp; 01772 381 429<br><span style="color:#C7A24A">A complete Indian feast. One clear price.</span></td></tr>'
  || '</table></td></tr></table></body></html>'
$f$;

create or replace function public.notify_booking() returns trigger
language plpgsql security definer set search_path = public, extensions, net as $$
declare
  k text := (select value from app_secrets where key = 'resend_api_key');
  owner text := (select value from app_secrets where key = 'owner_email');
  sender text := coalesce((select value from app_secrets where key = 'from_email'), 'The Indian Table <onboarding@resend.dev>');
  hdr jsonb;
  nye boolean := coalesce(new.occasion = 'New Year''s Eve', false);
  pretty text := to_char(new.booking_date, 'FMDay, FMDD FMMonth YYYY');
  tel text := regexp_replace(new.phone, '[^0-9+]', '', 'g');
  summary text := '<div style="background:#F6F1E6;border:1px solid #C7A24A;border-radius:14px;padding:20px 22px;margin:18px 0 22px;text-align:center">'
      || '<div style="font-family:Georgia,''Times New Roman'',serif;font-size:30px;font-weight:bold;color:#12382E;line-height:1.1">'
      || new.party_size || case when new.party_size = 1 then ' guest' else ' guests' end || '</div>'
      || '<div style="margin-top:8px;font-family:Arial,sans-serif;font-size:16px;color:#202421">' || esc(pretty) || ' &nbsp;&#9670;&nbsp; <b>' || esc(new.booking_time) || '</b></div></div>';
  owner_body text;
  guest_body text;
  owner_html text;
  guest_html text;
begin
  if k is null or owner is null then return new; end if;
  hdr := jsonb_build_object('Authorization', 'Bearer ' || k, 'Content-Type', 'application/json');

  owner_body :=
    '<div style="font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8a6d22">' || (case when nye then '&#10022; New Year''s Eve booking &#10022;' else 'New table booking' end) || '</div>'
    || '<div style="font-family:Georgia,''Times New Roman'',serif;font-size:28px;font-weight:bold;color:#12382E;margin-top:6px">' || esc(new.name) || '</div>'
    || summary
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">'
    || email_row('Phone', '<a href="tel:' || tel || '" style="color:#12382E;font-weight:bold">' || esc(new.phone) || '</a>')
    || email_row('Email', '<a href="mailto:' || esc(new.email) || '" style="color:#12382E">' || esc(new.email) || '</a>')
    || email_row('Highchairs', new.highchairs::text)
    || case when coalesce(new.table_selections, '') <> ''
         then email_row('Guests & price', esc(new.table_selections))
         else email_row('Interested in', case coalesce(new.table_pref, '') when 'classic' then 'Classic Table' when 'signature' then 'Signature Table' when 'grand' then 'Grand Table' when 'family' then 'Family Table' when 'alacarte' then 'À la carte' else 'Not sure yet' end)
       end
    || email_row('Children (11 and under)', new.children::text)
    || email_row('Occasion', coalesce(nullif(esc(new.occasion), ''), '-'))
    || email_row('Allergies / dietary', coalesce(nullif(esc(new.notes), ''), 'None given'), new.notes is not null and new.notes <> '')
    || email_row('Marketing consent', case when new.marketing_consent then 'Yes' else 'No' end)
    || '</table>'
    || '<div style="margin-top:26px">' || email_button('tel:' || tel, 'Call guest', true) || email_button('mailto:' || esc(new.email) || '?subject=Your%20table%20at%20The%20Indian%20Table', 'Reply by email', false) || '</div>'
    || '<div style="margin-top:18px;font-size:12px;color:#8a8a8a">Booking ref ' || new.id || '</div>';
  owner_html := case when nye
    then email_shell_nye(new.name || ' for ' || new.party_size || ' on ' || pretty || ' at ' || new.booking_time, owner_body)
    else email_shell(new.name || ' for ' || new.party_size || ' on ' || pretty || ' at ' || new.booking_time, owner_body) end;

  perform net.http_post('https://api.resend.com/emails',
    jsonb_build_object('from', sender, 'to', jsonb_build_array(owner), 'reply_to', new.email,
      'subject', (case when nye then '🎆 New Year''s Eve booking: ' else 'New booking: ' end) || new.name || ', ' || new.party_size || ' on ' || to_char(new.booking_date, 'FMDD FMMon') || ' at ' || new.booking_time,
      'html', owner_html),
    headers := hdr);

  guest_body :=
    '<div style="font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8a6d22">' || (case when nye then '&#10022; Your New Year''s Eve request &#10022;' else 'Booking request received' end) || '</div>'
    || '<div style="font-family:Georgia,''Times New Roman'',serif;font-size:28px;font-weight:bold;color:#12382E;margin-top:6px">Thank you, ' || esc(split_part(new.name, ' ', 1)) || '</div>'
    || '<p style="margin:14px 0 0">' || (case when nye then 'We have your request for New Year''s Eve. Our team will confirm it with you shortly, and we look forward to seeing out the year with you.' else 'We have your request for a table with us. Our team will confirm it with you shortly.' end) || '</p>'
    || summary
    || case when nye and coalesce(new.table_selections, '') <> ''
         then '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' || email_row('Your booking', esc(new.table_selections)) || '</table><p style="font-size:13px;color:#6b6b6b">Drinks and extras are ordered separately.</p>'
         else '' end
    || '<p style="margin:0 0 6px">Need to change something, or have an allergy to tell us about? Please call us and we will be happy to help.</p>'
    || '<div style="margin-top:20px">' || email_button('tel:+441772381429', 'Call 01772 381 429', true) || '</div>';
  guest_html := case when nye
    then email_shell_nye('We have received your New Year''s Eve booking', guest_body)
    else email_shell('We have received your table request', guest_body) end;

  -- Guest acknowledgement (only delivers once a sending domain is verified in Resend).
  perform net.http_post('https://api.resend.com/emails',
    jsonb_build_object('from', sender, 'to', jsonb_build_array(new.email), 'reply_to', owner,
      'subject', (case when nye then '🎆 We have received your New Year''s Eve booking' else 'We have received your table request' end) || ' | The Indian Table', 'html', guest_html),
    headers := hdr);
  return new;
exception when others then
  return new; -- never block a booking because email failed
end $$;
