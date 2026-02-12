-- Supabase schema for Emeney Barbershop appointments
-- Date: 2026-02-08

-- Enable extensions
create extension if not exists "pgcrypto";

-- ==========
-- Types
-- ==========
create type appointment_status as enum ('pending', 'confirmed', 'cancelled', 'completed', 'no_show');
create type user_role as enum ('client', 'admin');

-- ==========
-- Profiles (linked to auth.users)
-- ==========
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role user_role not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles(role);

-- ==========
-- Business hours / availability by day of week (0=Sunday ... 6=Saturday)
-- ==========
create table if not exists public.business_hours (
  id uuid primary key default gen_random_uuid(),
  day_of_week int not null check (day_of_week between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  is_closed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (day_of_week)
);

-- ==========
-- Time slots (hourly availability)
-- ==========
create table if not exists public.time_slots (
  id uuid primary key default gen_random_uuid(),
  slot_date date not null,
  slot_time time not null,
  is_available boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (slot_date, slot_time)
);

create index if not exists time_slots_date_idx on public.time_slots(slot_date);

-- ==========
-- Appointments
-- ==========
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  slot_id uuid references public.time_slots(id) on delete set null,
  appointment_date date not null,
  appointment_time time not null,
  status appointment_status not null default 'pending',
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists appointments_client_idx on public.appointments(client_id);
create index if not exists appointments_status_idx on public.appointments(status);
create index if not exists appointments_date_idx on public.appointments(appointment_date);
-- Un cliente solo puede tener una cita activa por día
create unique index if not exists appointments_unique_active_client_date
  on public.appointments(appointment_date, client_id)
  where status <> 'cancelled';

-- ==========
-- Message templates (admin can customize)
-- ==========
create table if not exists public.message_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  template text not null,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==========
-- Settings (business configuration)
-- ==========
create table if not exists public.settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==========
-- Blocked Dates (days the business is closed manually)
-- ==========
create table if not exists public.blocked_dates (
  id uuid primary key default gen_random_uuid(),
  blocked_date date not null unique,
  reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists blocked_dates_date_idx on public.blocked_dates(blocked_date);

-- ==========
-- Auto-updated timestamps
-- ==========
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger set_business_hours_updated_at
before update on public.business_hours
for each row execute function public.set_updated_at();

create trigger set_time_slots_updated_at
before update on public.time_slots
for each row execute function public.set_updated_at();

create trigger set_appointments_updated_at
before update on public.appointments
for each row execute function public.set_updated_at();

create trigger set_message_templates_updated_at
before update on public.message_templates
for each row execute function public.set_updated_at();

create trigger set_settings_updated_at
before update on public.settings
for each row execute function public.set_updated_at();

-- ==========
-- RLS
-- ==========
alter table public.profiles enable row level security;
alter table public.business_hours enable row level security;
alter table public.time_slots enable row level security;
alter table public.appointments enable row level security;
alter table public.message_templates enable row level security;
alter table public.settings enable row level security;

-- Profiles: users can read/update their own profile
create policy "Profiles: read own" on public.profiles
  for select using (auth.uid() = id);

create policy "Profiles: update own" on public.profiles
  for update using (auth.uid() = id);

-- Admins can read all profiles
create policy "Profiles: admin read all" on public.profiles
  for select using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

-- Business hours: anyone can read, only admins can write
create policy "Business hours: read" on public.business_hours
  for select using (true);

create policy "Business hours: admin write" on public.business_hours
  for insert with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Business hours: admin update" on public.business_hours
  for update using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Business hours: admin delete" on public.business_hours
  for delete using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

-- Time slots: anyone can read, only admins can write
create policy "Time slots: read" on public.time_slots
  for select using (true);

create policy "Time slots: admin write" on public.time_slots
  for insert with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Time slots: admin update" on public.time_slots
  for update using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Time slots: admin delete" on public.time_slots
  for delete using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

-- Appointments: clients can create/read their own, admins can read/update all
create policy "Appointments: client read own" on public.appointments
  for select using (auth.uid() = client_id);

create policy "Appointments: client create" on public.appointments
  for insert with check (auth.uid() = client_id);

-- Los clientes NO pueden modificar ni eliminar sus citas una vez creadas
-- Solo el administrador puede hacerlo

create policy "Appointments: admin read all" on public.appointments
  for select using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Appointments: admin update all" on public.appointments
  for update using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Appointments: admin delete" on public.appointments
  for delete using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

-- Message templates: only admins
create policy "Templates: admin read" on public.message_templates
  for select using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Templates: admin write" on public.message_templates
  for insert with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Templates: admin update" on public.message_templates
  for update using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Templates: admin delete" on public.message_templates
  for delete using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

-- Settings: anyone can read, only admins can write
create policy "Settings: read" on public.settings
  for select using (true);

create policy "Settings: admin write" on public.settings
  for insert with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Settings: admin update" on public.settings
  for update using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Settings: admin delete" on public.settings
  for delete using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

-- ==========
-- Seed default template
-- ==========
insert into public.message_templates (name, template)
values (
  'confirmacion_whatsapp',
  'Hola {{nombre}}, tu cita para {{fecha}} a las {{hora}} ha sido confirmada. ¡Te esperamos!'
) on conflict do nothing;

-- ==========
-- Seed business hours (Lunes a Domingo, 8am-8pm, almuerzo 12-2pm)
-- ==========
insert into public.business_hours (day_of_week, opens_at, closes_at, is_closed) values
  (0, '08:00', '20:00', false), -- Domingo
  (1, '08:00', '20:00', false), -- Lunes
  (2, '08:00', '20:00', false), -- Martes
  (3, '08:00', '20:00', false), -- Miércoles
  (4, '08:00', '20:00', false), -- Jueves
  (5, '08:00', '20:00', false), -- Viernes
  (6, '08:00', '20:00', false)  -- Sábado
on conflict (day_of_week) do nothing;

-- ==========
-- Seed default settings
-- ==========
insert into public.settings (key, value) values
  ('appointment_interval', '60'),
  ('break_start', '"12:00"'),
  ('break_end', '"14:00"'),
  ('business_name', '"Emeney Barbershop"')
on conflict (key) do nothing;

-- ==========
-- Functions
-- ==========

-- Función para confirmar una cita (solo admin)
create or replace function public.confirm_appointment(appointment_id uuid)
returns void as $$
begin
  -- Verificar que el usuario es admin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Solo los administradores pueden confirmar citas';
  end if;

  update public.appointments
  set status = 'confirmed'
  where id = appointment_id;

  -- Marcar el slot como no disponible
  update public.time_slots
  set is_available = false
  where id = (select slot_id from public.appointments where id = appointment_id);
end;
$$ language plpgsql security definer;

-- Función para cancelar una cita (solo admin)
create or replace function public.cancel_appointment(appointment_id uuid)
returns void as $$
declare
  v_slot_id uuid;
begin
  -- Verificar que el usuario es admin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Solo los administradores pueden cancelar citas';
  end if;

  -- Obtener el slot_id antes de actualizar
  select slot_id into v_slot_id from public.appointments where id = appointment_id;

  update public.appointments
  set status = 'cancelled'
  where id = appointment_id;

  -- Liberar el slot para que esté disponible de nuevo
  if v_slot_id is not null then
    update public.time_slots
    set is_available = true
    where id = v_slot_id;
  end if;
end;
$$ language plpgsql security definer;

-- Función para marcar cita como completada (solo admin)
create or replace function public.complete_appointment(appointment_id uuid)
returns void as $$
begin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Solo los administradores pueden completar citas';
  end if;

  update public.appointments
  set status = 'completed'
  where id = appointment_id;
end;
$$ language plpgsql security definer;

-- Función para marcar cita como no-show (solo admin)
create or replace function public.mark_no_show(appointment_id uuid)
returns void as $$
begin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Solo los administradores pueden marcar como no-show';
  end if;

  update public.appointments
  set status = 'no_show'
  where id = appointment_id;
end;
$$ language plpgsql security definer;

-- Función para crear una cita desde el admin
create or replace function public.admin_create_appointment(
  p_client_id uuid,
  p_appointment_date date,
  p_appointment_time time,
  p_notes text default null
)
returns uuid as $$
declare
  v_appointment_id uuid;
  v_slot_id uuid;
begin
  -- Verificar que el usuario es admin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Solo los administradores pueden crear citas directamente';
  end if;

  -- Buscar o crear el slot
  select id into v_slot_id
  from public.time_slots
  where slot_date = p_appointment_date and slot_time = p_appointment_time;

  if v_slot_id is null then
    insert into public.time_slots (slot_date, slot_time, is_available, created_by)
    values (p_appointment_date, p_appointment_time, false, auth.uid())
    returning id into v_slot_id;
  else
    update public.time_slots set is_available = false where id = v_slot_id;
  end if;

  -- Crear la cita
  insert into public.appointments (
    client_id, slot_id, appointment_date, appointment_time, status, notes, created_by
  )
  values (
    p_client_id, v_slot_id, p_appointment_date, p_appointment_time, 'pending', p_notes, auth.uid()
  )
  returning id into v_appointment_id;

  return v_appointment_id;
end;
$$ language plpgsql security definer;

-- Función para eliminar una cita (solo admin) y liberar el slot
create or replace function public.delete_appointment(appointment_id uuid)
returns void as $$
declare
  v_slot_id uuid;
begin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Solo los administradores pueden eliminar citas';
  end if;

  -- Obtener el slot antes de eliminar
  select slot_id into v_slot_id from public.appointments where id = appointment_id;

  -- Eliminar la cita
  delete from public.appointments where id = appointment_id;

  -- Liberar el slot
  if v_slot_id is not null then
    update public.time_slots
    set is_available = true
    where id = v_slot_id;
  end if;
end;
$$ language plpgsql security definer;

-- Función para generar mensaje de WhatsApp personalizado
create or replace function public.generate_whatsapp_message(appointment_id uuid)
returns text as $$
declare
  v_template text;
  v_client_name text;
  v_date text;
  v_time text;
  v_message text;
begin
  -- Obtener el template activo
  select template into v_template
  from public.message_templates
  where name = 'confirmacion_whatsapp' and is_active = true
  limit 1;

  if v_template is null then
    v_template := 'Hola {{nombre}}, tu cita para {{fecha}} a las {{hora}} ha sido confirmada. ¡Te esperamos!';
  end if;

  -- Obtener datos de la cita
  select
    p.full_name,
    to_char(a.appointment_date, 'DD/MM/YYYY'),
    to_char(a.appointment_time, 'HH12:MI AM')
  into v_client_name, v_date, v_time
  from public.appointments a
  join public.profiles p on p.id = a.client_id
  where a.id = appointment_id;

  -- Reemplazar placeholders
  v_message := replace(v_template, '{{nombre}}', coalesce(v_client_name, 'Cliente'));
  v_message := replace(v_message, '{{fecha}}', coalesce(v_date, ''));
  v_message := replace(v_message, '{{hora}}', coalesce(v_time, ''));

  return v_message;
end;
$$ language plpgsql security definer;

-- Función para obtener slots disponibles de un día
-- Genera slots dinámicamente basándose en business_hours
create or replace function public.get_available_slots(p_date date)
returns table (
  slot_id uuid,
  slot_time time,
  is_available boolean
) as $$
declare
  v_day_of_week int;
  v_opens_at time;
  v_closes_at time;
  v_is_closed boolean;
  v_is_blocked boolean;
  v_slot_interval int;
  v_interval_value jsonb;
begin
  -- Obtener día de la semana (0=Domingo)
  v_day_of_week := extract(dow from p_date);
  
  -- Verificar si el día está bloqueado manualmente
  select exists(
    select 1 from public.blocked_dates bd where bd.blocked_date = p_date
  ) into v_is_blocked;
  
  -- Si está bloqueado, no retornar ningún slot
  if v_is_blocked then
    return;
  end if;
  
  -- Obtener horario de ese día de la semana
  select bh.opens_at, bh.closes_at, bh.is_closed 
  into v_opens_at, v_closes_at, v_is_closed
  from public.business_hours bh
  where bh.day_of_week = v_day_of_week;
  
  -- Si no hay configuración o está cerrado, no retornar slots
  if v_opens_at is null or v_is_closed then
    return;
  end if;
  
  -- Obtener intervalo de citas (default 60 minutos)
  -- El valor puede ser jsonb como 60 o "60"
  select s.value into v_interval_value
  from public.settings s
  where s.key = 'appointment_interval';
  
  if v_interval_value is not null then
    -- Remover comillas si es string
    v_slot_interval := regexp_replace(v_interval_value::text, '[^0-9]', '', 'g')::int;
  end if;
  
  if v_slot_interval is null or v_slot_interval < 15 then
    v_slot_interval := 60;
  end if;
  
  -- Generar slots dinámicamente
  return query
  with time_series as (
    select generate_series(
      ('2000-01-01 ' || v_opens_at)::timestamp,
      ('2000-01-01 ' || v_closes_at)::timestamp - (v_slot_interval || ' minutes')::interval,
      (v_slot_interval || ' minutes')::interval
    )::time as slot_time
  )
  select 
    coalesce(
      (select ts.id from public.time_slots ts where ts.slot_date = p_date and ts.slot_time = t.slot_time),
      gen_random_uuid()
    ) as slot_id,
    t.slot_time,
    -- Disponible si no hay cita activa en ese horario
    not exists (
      select 1 from public.appointments a
      where a.appointment_date = p_date
        and a.appointment_time = t.slot_time
        and a.status in ('pending', 'confirmed')
    ) as is_available
  from time_series t
  order by t.slot_time;
end;
$$ language plpgsql security definer;

-- Función para crear un perfil automáticamente al registrarse
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'Usuario'),
    new.raw_user_meta_data->>'phone',
    'client'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger para crear perfil automáticamente
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Función para reservar cita (cliente)
create or replace function public.book_appointment(
  p_slot_id uuid,
  p_notes text default null
)
returns uuid as $$
declare
  v_appointment_id uuid;
  v_date date;
  v_time time;
  v_existing_count int;
begin
  -- Verificar que el slot existe y está disponible
  select slot_date, slot_time into v_date, v_time
  from public.time_slots
  where id = p_slot_id and is_available = true;

  if v_date is null then
    raise exception 'El horario seleccionado no está disponible';
  end if;

  -- Verificar que el cliente no tenga otra cita activa en el mismo día
  select count(*) into v_existing_count
  from public.appointments
  where client_id = auth.uid()
    and appointment_date = v_date
    and status <> 'cancelled';

  if v_existing_count > 0 then
    raise exception 'Ya tienes una cita reservada para este día';
  end if;

  -- Marcar slot como no disponible
  update public.time_slots
  set is_available = false
  where id = p_slot_id;

  -- Crear la cita
  insert into public.appointments (
    client_id, slot_id, appointment_date, appointment_time, status, notes, created_by
  )
  values (
    auth.uid(), p_slot_id, v_date, v_time, 'pending', p_notes, auth.uid()
  )
  returning id into v_appointment_id;

  return v_appointment_id;
end;
$$ language plpgsql security definer;

-- ==========
-- Funciones para gestión de slots y citas
-- ==========

-- Función para generar slots para los próximos N días (por defecto 30 días)
-- Horario: 8am-8pm, excluyendo almuerzo (12pm, 1pm)
-- Cada slot = 1 hora
create or replace function public.generate_future_slots(days_ahead int default 30)
returns void as $$
declare
  v_date date;
  v_hour int;
begin
  -- Generar para los próximos N días
  for i in 1..days_ahead loop
    v_date := current_date + i;
    
    -- Horas de trabajo: 8, 9, 10, 11, 14, 15, 16, 17, 18, 19 (excluye 12, 13)
    for v_hour in 8..19 loop
      -- Saltar hora de almuerzo (12pm y 1pm)
      if v_hour not in (12, 13) then
        insert into public.time_slots (slot_date, slot_time, is_available)
        values (v_date, make_time(v_hour, 0, 0), true)
        on conflict (slot_date, slot_time) do nothing;
      end if;
    end loop;
  end loop;
end;
$$ language plpgsql security definer;

-- Función para limpiar slots y citas pasados
create or replace function public.cleanup_past_data()
returns void as $$
begin
  -- Eliminar citas pasadas (antes de hoy)
  delete from public.appointments
  where appointment_date < current_date;
  
  -- Eliminar slots pasados
  delete from public.time_slots
  where slot_date < current_date;
end;
$$ language plpgsql security definer;

-- Función para mantenimiento diario: limpia pasado y asegura futuro
create or replace function public.daily_maintenance()
returns void as $$
begin
  -- Limpiar datos pasados
  perform public.cleanup_past_data();
  
  -- Asegurar que siempre hay slots para los próximos 30 días
  perform public.generate_future_slots(30);
end;
$$ language plpgsql security definer;

-- ==========
-- Configuración de pg_cron para mantenimiento diario
-- NOTA: Ejecutar esto en Supabase Dashboard > SQL Editor después de habilitar pg_cron
-- ==========
-- Primero habilitar la extensión pg_cron en Supabase Dashboard > Database > Extensions
-- Luego ejecutar:
--
-- Mantenimiento diario a las 2:00 AM (limpia pasado y genera futuro)
-- select cron.schedule(
--   'daily-maintenance',
--   '0 2 * * *',
--   $$select public.daily_maintenance()$$
-- );
--
-- Para ver los jobs programados:
-- select * from cron.job;
--
-- Para eliminar un job:
-- select cron.unschedule('daily-maintenance');
--
-- IMPORTANTE: Al instalar inicialmente, ejecutar manualmente:
-- select public.generate_future_slots(30);
