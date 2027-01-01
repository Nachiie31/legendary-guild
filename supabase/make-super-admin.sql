-- Register on the website first. Then put your email below and run this once.
update public.profiles set role = 'super_admin' where email = lower('you@example.com');
