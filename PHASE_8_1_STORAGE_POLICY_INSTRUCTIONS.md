# Phase 8.1 — Supabase Storage Policy Instructions (`car-images`)

> **Status: NOT APPLIED YET.**  
> These changes must be applied manually by the project owner **after** reviewing and approving [20261219_phase8_1_security_hardening.sql](supabase/migrations/20261219_phase8_1_security_hardening.sql).

---

## Why Storage Policies Are Separate From the Main SQL Migration

The Phase 8.1A read-only audit confirmed:

- `storage.objects` is owned by `supabase_storage_admin`.
- The SQL Editor / migration execution role `postgres` is **not** a superuser (`rolsuper = false`) and is **not** a member of `supabase_storage_admin` (`postgres_is_storage_admin = false`).
- Putting `DROP POLICY` / `CREATE POLICY` statements for `storage.objects` inside the main `BEGIN; ... COMMIT;` transaction risks failing with `ERROR: 42501: must be owner of table objects` and rolling back the `public.vehicles`, `public.blog_posts`, `public.settings`, and `public.get_my_role()` security fixes.

Therefore, manage `car-images` Storage policies through **Supabase Dashboard → Storage → Policies** (which executes under Supabase Storage's administrative privileges).

---

## Why `INSERT`, `UPDATE`, and `DELETE` Are All Required

In [admin/js/admin.js](admin/js/admin.js), both vehicle image uploads (line 701) and blog cover image uploads (line 868) call:

```js
sb.storage.from("car-images").upload(filePath, file, { upsert: true });
```

In Supabase Storage:

- **`INSERT`** allows creating a new object in `car-images`.
- **`UPDATE`** is required when `{ upsert: true }` overwrites an existing object path (`cars/...` or `blog/...`). Without an `UPDATE` policy, upsert calls can fail when replacing an existing file at the same path.
- **`DELETE`** allows authorized staff to delete obsolete vehicle or blog images from the bucket.

*(Note: Keep `bucket_id = 'car-images'` on every policy so these rules never grant access to other buckets.)*

---

## Step-by-Step Changes in Supabase Dashboard

Navigate to: **Supabase Dashboard → Storage → `car-images` → Policies** *(under `storage.objects`)*

### 1. Remove Unrestricted Authenticated Policies

Delete these two existing policies:

- **`Authenticated can upload car images`** (`INSERT`, `roles: authenticated`, `WITH CHECK: bucket_id = 'car-images'::text`)
- **`Authenticated can delete car images`** (`DELETE`, `roles: authenticated`, `USING: bucket_id = 'car-images'::text`)

### 2. Preserve the Public Read Policy

**Keep this policy unchanged:**

- **Name:** `Public can view car images`
- **Command:** `SELECT`
- **Target role:** `public`
- **USING expression:**
  ```sql
  bucket_id = 'car-images'::text
  ```

### 3. Add Role-Restricted `INSERT` Policy

- **Name:** `Content roles can upload car images`
- **Allowed operation:** `INSERT`
- **Target role:** `authenticated`
- **WITH CHECK expression:**
  ```sql
  (bucket_id = 'car-images'::text)
  AND (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]))
  ```

### 4. Add Role-Restricted `UPDATE` Policy (for `upsert: true`)

- **Name:** `Content roles can update car images`
- **Allowed operation:** `UPDATE`
- **Target role:** `authenticated`
- **USING expression:**
  ```sql
  (bucket_id = 'car-images'::text)
  AND (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]))
  ```
- **WITH CHECK expression:**
  ```sql
  (bucket_id = 'car-images'::text)
  AND (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]))
  ```

### 5. Add Role-Restricted `DELETE` Policy

- **Name:** `Content roles can delete car images`
- **Allowed operation:** `DELETE`
- **Target role:** `authenticated`
- **USING expression:**
  ```sql
  (bucket_id = 'car-images'::text)
  AND (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]))
  ```

---

## Prerequisite Order

1. Confirm your Owner account has an active row in `public.agency_users` (`role = 'owner'`, `active = true`).
2. Run the main migration [20261219_phase8_1_security_hardening.sql](supabase/migrations/20261219_phase8_1_security_hardening.sql) in **SQL Editor**.
3. Apply the Storage policy updates above in **Storage → Policies**.
4. *(Recommended)* In **Storage → Buckets → `car-images`**, configure a `file_size_limit` (e.g. `5 MB`) and `allowed_mime_types` (`image/jpeg, image/png, image/webp`) to match the admin `<input accept=".jpg,.jpeg,.png,.webp" />` fields.

---

## Post-Application Verification Steps

1. **Inspect active policies (read-only SQL):**
   ```sql
   SELECT policyname, cmd, permissive, roles, qual, with_check
   FROM pg_policies
   WHERE schemaname = 'storage' AND tablename = 'objects'
   ORDER BY cmd, policyname;
   ```
   Confirm:
   - `"Authenticated can upload car images"` and `"Authenticated can delete car images"` are **gone**.
   - `"Public can view car images"` remains for `{public}` `SELECT`.
   - Only the 3 `"Content roles can ... car images"` policies exist for `{authenticated}` `INSERT`/`UPDATE`/`DELETE`.

2. **Public website read check (`anon`):**
   - Load `/`, `/our-cars.html`, and a published blog post using a `car-images` URL in an incognito window; confirm images load with HTTP `200`.

3. **Authorized upload & upsert check (`owner` and `content_manager`):**
   - Upload a test image via **Admin → Manage Cars** and **Admin → Blog Posts** (both new upload and replacing an existing image with `upsert: true`); confirm upload succeeds and the image renders via `getPublicUrl()`.
   - Remove the temporary test file afterward.

4. **Unauthorized write denial check:**
   - Using an `anon` client, an `authenticated` user without an active `agency_users` row, or an agency role (`marketing_agency`, `seo_specialist`, `ad_specialist`), confirm `storage.from('car-images').upload(...)`, upsert/update, and `.remove(...)` are rejected with a permission/RLS error.
