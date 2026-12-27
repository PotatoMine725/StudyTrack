begin;

create schema studytrack_private;
revoke all on schema studytrack_private from public, anon, authenticated, service_role;

create function studytrack_private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := statement_timestamp();
  return new;
end;
$$;

revoke all on function studytrack_private.set_updated_at() from public, anon, authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users (id) on update no action on delete restrict,
  full_name varchar(100) not null check (full_name !~ '(^[[:space:]]|[[:space:]]$|^$)'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on update no action on delete restrict,
  name varchar(100) not null check (name !~ '(^[[:space:]]|[[:space:]]$|^$)'),
  start_date date not null check (start_date between date '0001-01-01' and date '9999-12-31'),
  end_date date not null check (end_date between date '0001-01-01' and date '9999-12-31' and end_date >= start_date),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create unique index semesters_one_active_per_owner on public.semesters (owner_id) where is_active;

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on update no action on delete restrict,
  semester_id uuid not null,
  name varchar(150) not null check (name !~ '(^[[:space:]]|[[:space:]]$|^$)'),
  course_code varchar(30) check (course_code !~ '^[[:space:]]*$'),
  credits smallint check (credits between 0 and 30),
  instructor varchar(100) check (instructor !~ '^[[:space:]]*$'),
  description text check (char_length(description) <= 2000 and description !~ '^[[:space:]]*$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  foreign key (owner_id, semester_id) references public.semesters (owner_id, id) on update no action on delete restrict
);

create index courses_owner_semester on public.courses (owner_id, semester_id);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on update no action on delete restrict,
  course_id uuid not null,
  title varchar(200) not null check (title !~ '(^[[:space:]]|[[:space:]]$|^$)'),
  description text check (char_length(description) <= 4000 and description !~ '^[[:space:]]*$'),
  deadline timestamptz(3) check (
    deadline >= make_timestamptz(1, 1, 1, 0, 0, 0, 'Asia/Ho_Chi_Minh')
    and deadline < make_timestamptz(10000, 1, 1, 0, 0, 0, 'Asia/Ho_Chi_Minh')
  ),
  priority text not null default 'MEDIUM' check (priority in ('LOW', 'MEDIUM', 'HIGH')),
  status text not null default 'TODO' check (status in ('TODO', 'IN_PROGRESS', 'COMPLETED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (owner_id, course_id) references public.courses (owner_id, id) on update no action on delete restrict
);

create index assignments_owner_course_deadline on public.assignments (owner_id, course_id, deadline);

create table public.class_schedules (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on update no action on delete restrict,
  course_id uuid not null,
  day_of_week smallint not null check (day_of_week between 1 and 7),
  start_time time not null,
  end_time time not null check (end_time > start_time and end_time < time '24:00'),
  location varchar(100) check (location !~ '^[[:space:]]*$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (owner_id, course_id) references public.courses (owner_id, id) on update no action on delete restrict
);

create index class_schedules_owner_course_weekday on public.class_schedules (owner_id, course_id, day_of_week);

alter table public.profiles enable row level security;
alter table public.semesters enable row level security;
alter table public.courses enable row level security;
alter table public.assignments enable row level security;
alter table public.class_schedules enable row level security;

create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy semesters_select_own on public.semesters for select to authenticated using (owner_id = (select auth.uid()));
create policy semesters_insert_own on public.semesters for insert to authenticated with check (owner_id = (select auth.uid()));
create policy semesters_update_own on public.semesters for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy semesters_delete_own on public.semesters for delete to authenticated using (owner_id = (select auth.uid()));

create policy courses_select_own on public.courses for select to authenticated using (owner_id = (select auth.uid()));
create policy courses_insert_own on public.courses for insert to authenticated with check (owner_id = (select auth.uid()));
create policy courses_update_own on public.courses for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy courses_delete_own on public.courses for delete to authenticated using (owner_id = (select auth.uid()));

create policy assignments_select_own on public.assignments for select to authenticated using (owner_id = (select auth.uid()));
create policy assignments_insert_own on public.assignments for insert to authenticated with check (owner_id = (select auth.uid()));
create policy assignments_update_own on public.assignments for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy assignments_delete_own on public.assignments for delete to authenticated using (owner_id = (select auth.uid()));

create policy class_schedules_select_own on public.class_schedules for select to authenticated using (owner_id = (select auth.uid()));
create policy class_schedules_insert_own on public.class_schedules for insert to authenticated with check (owner_id = (select auth.uid()));
create policy class_schedules_update_own on public.class_schedules for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy class_schedules_delete_own on public.class_schedules for delete to authenticated using (owner_id = (select auth.uid()));

revoke all on public.profiles, public.semesters, public.courses, public.assignments, public.class_schedules
  from public, anon, authenticated, service_role;

grant select on public.profiles, public.semesters, public.courses, public.assignments, public.class_schedules to authenticated;
grant delete on public.semesters, public.courses, public.assignments, public.class_schedules to authenticated;

grant insert (id, full_name), update (full_name) on public.profiles to authenticated;
grant insert (owner_id, name, start_date, end_date, is_active), update (name, start_date, end_date, is_active)
  on public.semesters to authenticated;
grant insert (owner_id, semester_id, name, course_code, credits, instructor, description),
  update (name, course_code, credits, instructor, description) on public.courses to authenticated;
grant insert (owner_id, course_id, title, description, deadline, priority, status),
  update (title, description, deadline, priority, status) on public.assignments to authenticated;
grant insert (owner_id, course_id, day_of_week, start_time, end_time, location),
  update (day_of_week, start_time, end_time, location) on public.class_schedules to authenticated;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function studytrack_private.set_updated_at();
create trigger semesters_set_updated_at before update on public.semesters
  for each row execute function studytrack_private.set_updated_at();
create trigger courses_set_updated_at before update on public.courses
  for each row execute function studytrack_private.set_updated_at();
create trigger assignments_set_updated_at before update on public.assignments
  for each row execute function studytrack_private.set_updated_at();
create trigger class_schedules_set_updated_at before update on public.class_schedules
  for each row execute function studytrack_private.set_updated_at();

create function public.create_semester(p_name text, p_start_date date, p_end_date date)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_semester uuid;
begin
  -- Serialize workflow calls without conflicting with FK key-share locks.
  perform 1 from public.profiles where id = v_owner for no key update;
  if not found then
    raise no_data_found using message = 'Profile unavailable';
  end if;

  insert into public.semesters (owner_id, name, start_date, end_date, is_active)
  values (v_owner, p_name, p_start_date, p_end_date, not exists (
    select 1 from public.semesters where owner_id = v_owner
  ))
  returning id into v_semester;

  return v_semester;
end;
$$;

create function public.activate_semester(p_semester_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_already_active boolean;
begin
  perform 1 from public.profiles where id = v_owner for no key update;
  if not found then
    raise no_data_found using message = 'Profile unavailable';
  end if;

  -- Verify and lock the target before modifying the old selection.
  select is_active into v_already_active
  from public.semesters where owner_id = v_owner and id = p_semester_id
  for no key update;
  if not found then
    raise no_data_found using message = 'Semester unavailable';
  end if;

  if not v_already_active then
    update public.semesters set is_active = false where owner_id = v_owner and is_active;
    update public.semesters set is_active = true where owner_id = v_owner and id = p_semester_id;
  end if;

  return p_semester_id;
end;
$$;

revoke all on function public.create_semester(text, date, date), public.activate_semester(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.create_semester(text, date, date), public.activate_semester(uuid) to authenticated;

commit;
