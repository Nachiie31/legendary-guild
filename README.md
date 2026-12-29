# Guild website

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor: paste all of `supabase/schema.sql` and Run.
3. Copy the Project URL and the publishable (or anon) key from the project's API settings.
   Never use the secret / service_role key in this website.

## 2. Vercel
1. Put this whole folder in a GitHub repository.
2. In Vercel: Add New > Project, and import the repository (Framework preset: Vite).
   Leave Root Directory empty.
3. Add environment variables:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_KEY` = your publishable or anon key
4. Deploy. If you change the variables later, redeploy.

There is no login: anyone with the link can edit or delete data. Share it only with the guild.

## Run on your own computer (optional)
    cp .env.example .env    # then fill in the two values
    npm install
    npm run dev
