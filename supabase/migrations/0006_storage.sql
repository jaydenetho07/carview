-- 0006: storage buckets
-- Two PRIVATE buckets. No public buckets under any circumstances.
-- All downloads use signed URLs.
--
-- Layout:
--   uploads/{user_id}/{job_ref}/original/{n}.jpg   (browser uploads, RLS)
--   uploads/{user_id}/{job_ref}/blurred/{n}.jpg    (service role writes)
--   renders/{user_id}/{job_id}.mp4                 (service role writes)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'uploads',
  'uploads',
  false,
  15728640, -- 15 MB per photo
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set public = false;

insert into storage.buckets (id, name, public)
values ('renders', 'renders', false)
on conflict (id) do update set public = false;

-- Users may manage objects only under their own user-id prefix in uploads.
create policy "uploads_insert_own_prefix"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "uploads_select_own_prefix"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "uploads_update_own_prefix"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "uploads_delete_own_prefix"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Renders are written by the service role only; users may read their own
-- prefix (signed URLs are still generated server-side).
create policy "renders_select_own_prefix"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'renders'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
