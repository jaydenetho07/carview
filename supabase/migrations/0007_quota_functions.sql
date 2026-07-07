-- 0007: quota functions
-- Atomic quota accounting. Called by the server with the service role.
-- consume_video_quota returns the usage period id when a unit was consumed,
-- or null when there is no active period or the quota is exhausted.

create or replace function public.consume_video_quota(p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_period_id uuid;
begin
  update public.usage_periods
  set videos_used = videos_used + 1
  where id = (
    select id from public.usage_periods
    where user_id = p_user_id
      and period_start <= now()
      and period_end > now()
    order by period_start desc
    limit 1
  )
  and videos_used < video_quota
  returning id into v_period_id;

  return v_period_id;
end;
$$;

create or replace function public.refund_video_quota(p_period_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.usage_periods
  set videos_used = greatest(videos_used - 1, 0)
  where id = p_period_id;
end;
$$;

-- Only the service role may call these.
revoke execute on function public.consume_video_quota(uuid) from public, anon, authenticated;
revoke execute on function public.refund_video_quota(uuid) from public, anon, authenticated;
