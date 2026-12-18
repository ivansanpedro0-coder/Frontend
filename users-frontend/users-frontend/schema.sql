-- Table the backend expects (inferred from the backend code).
-- Run in the Supabase SQL editor ONLY if the table does not exist yet.
CREATE TABLE IF NOT EXISTS users_info (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name   varchar(50)  NOT NULL,
  last_name    varchar(50)  NOT NULL,
  hash         text         NOT NULL,
  phone_number varchar(50),
  email        varchar(100) NOT NULL,
  date         date         DEFAULT CURRENT_DATE
);
CREATE UNIQUE INDEX IF NOT EXISTS users_info_email_lower_idx ON users_info (LOWER(email));
