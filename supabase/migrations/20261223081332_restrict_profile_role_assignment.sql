-- Prevent users from assigning their own role through direct profile inserts.
revoke insert on table public.profiles from authenticated;
grant insert (id, full_name, city, country, avatar_url, bio)
on table public.profiles to authenticated;
