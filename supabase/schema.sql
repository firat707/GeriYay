-- =============================================================================
-- Geri Yayılımlı Öğrenme — Supabase (PostgreSQL) veri tabanı kurulumu
-- Supabase > SQL Editor'de bir kez çalıştırın. Tekrar çalıştırmak güvenlidir;
-- mevcut kayıtlar silinmez.
--
-- Güvenlik modeli:
--   * Tarayıcıdaki genel (publishable/anon) anahtar tablolara DOĞRUDAN erişemez.
--   * Katılımcılar submit_session() ile sonuç ekler, save_session_draft() ile taslak yazar; okuyamaz,
--     sonuçları değiştiremez, silemez.
--   * Okuma/dışa aktarma/silme yalnızca araştırmacı şifresiyle çalışan
--     admin_*() fonksiyonlarıyla yapılır. Şifre bcrypt özeti olarak saklanır.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

create schema if not exists geriyay_private;
revoke all on schema geriyay_private from public, anon, authenticated;

create table if not exists geriyay_private.researcher_secret (
    id            integer primary key default 1 check (id = 1),
    password_hash text not null,
    updated_at    timestamptz not null default now()
);

create table if not exists public.session_records (
    id                    bigint generated always as identity primary key,
    client_record_id      text,
    participant_id        text not null,
    education_level       text,
    prior_experience      text,
    department            text,
    scenario_id           text not null,
    scenario_topic        text,
    epoch                 integer not null,
    time_phase1_sec       double precision,
    time_phase2_sec       double precision,
    time_phase3_sec       double precision,
    time_phase4_sec       double precision,
    total_time_sec        double precision,
    pre_confidence        double precision,
    loss_score            double precision,
    mce_score             double precision,
    paas_effort           integer,
    epistemic_clarity     integer,
    learner_output        text,
    root_layer            text,
    updated_schema_rule   text,
    qualitative_feedback  text,
    "timestamp"           text,
    post_confidence       double precision,
    dissonance_time_sec   double precision,
    backprop_errors       integer,
    backprop_log          text,
    bp_time_l3_sec        double precision,
    bp_time_l2_sec        double precision,
    bp_time_l1_sec        double precision,
    bp_time_l0_sec        double precision,
    survey_duration_sec   double precision,
    server_timestamp      timestamptz not null default now(),
    tab_switches          integer default 0,
    hidden_time_sec       double precision default 0,
    device_type           text,
    scenario_order        text,
    away_time_sec         double precision,
    wall_time_sec         double precision,
    transition_time_sec   double precision,
    -- Katılımcı + vaka + döngü çalışmada tek kez görülür: mükerrer kayıt veri
    -- tabanı düzeyinde engellenir (ilk gelen kayıt korunur).
    constraint session_records_logical_key unique (participant_id, scenario_id, epoch)
);

-- Doğrudan tablo erişimi kapalı: RLS açık ve hiçbir politika yok + yetkiler geri alınır.
alter table public.session_records enable row level security;
revoke all on public.session_records from anon, authenticated;

-- Yardımcılar: JSON alanını güvenle sayıya/metne çevirir (bozuk değer kaydı düşürmez).
create or replace function geriyay_private.num(p jsonb, k text)
returns double precision language sql immutable set search_path = '' as $$
    select case when jsonb_typeof(p -> k) = 'number' then (p ->> k)::double precision end
$$;

create or replace function geriyay_private.int(p jsonb, k text)
returns integer language sql immutable set search_path = '' as $$
    select round(geriyay_private.num(p, k))::integer
$$;

create or replace function geriyay_private.txt(p jsonb, k text, max_len integer default 20000)
returns text language sql immutable set search_path = '' as $$
    select case when p ? k and jsonb_typeof(p -> k) <> 'null' then left(p ->> k, max_len) end
$$;

create or replace function geriyay_private.check_password(p_password text)
returns void language plpgsql security definer set search_path = '' as $$
begin
    if not exists (
        select 1 from geriyay_private.researcher_secret s
        where s.password_hash = extensions.crypt(coalesce(p_password, ''), s.password_hash)
    ) then
        raise exception 'Geçersiz araştırmacı şifresi' using errcode = '28P01';
    end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Katılımcı kaydı (tarayıcıdan çağrılır)
-- -----------------------------------------------------------------------------
-- Taslaklar analizlerden ayrı tutulur. Rastgele UUID yalnızca aynı taslağı günceller.
create table if not exists public.session_drafts (
    draft_id uuid primary key,
    participant_id text not null,
    scenario_id text not null,
    epoch integer not null,
    revision bigint not null,
    answers jsonb not null,
    updated_at timestamptz not null default now()
);
create index if not exists session_drafts_cycle on public.session_drafts(participant_id, scenario_id, epoch);
alter table public.session_drafts enable row level security;
revoke all on public.session_drafts from public, anon, authenticated;

create or replace function public.save_session_draft(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    v_participant text := left(nullif(trim(p ->> 'participantId'), ''), 128);
    v_scenario text := left(nullif(trim(p ->> 'scenarioId'), ''), 128);
    v_epoch integer := geriyay_private.int(p, 'epoch');
begin
    if v_participant is null or v_scenario is null or v_epoch is null
       or octet_length(p::text) > 200000 then
        raise exception 'Geçersiz taslak';
    end if;
    -- Son gönderimle yarışan veya sonradan ulaşan istekler taslağı geri getirmesin.
    perform pg_advisory_xact_lock(hashtext(v_participant), hashtext(v_scenario || ':' || v_epoch));
    if not exists (select from public.session_records
                   where participant_id=v_participant and scenario_id=v_scenario and epoch=v_epoch) then
        insert into public.session_drafts as d (draft_id, participant_id, scenario_id, epoch, revision, answers)
        values ((p->>'draftId')::uuid, v_participant, v_scenario, v_epoch, (p->>'revision')::bigint, p)
        on conflict (draft_id) do update
        set answers=excluded.answers, revision=excluded.revision, updated_at=clock_timestamp()
        where d.revision < excluded.revision and d.participant_id=v_participant
          and d.scenario_id=v_scenario and d.epoch=v_epoch;
    end if;
    return jsonb_build_object('status','success');
end;
$$;
revoke all on function public.save_session_draft(jsonb) from public;
grant execute on function public.save_session_draft(jsonb) to anon, authenticated;

create or replace function public.submit_session(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    v_id bigint;
    v_participant text := left(nullif(trim(p ->> 'participantId'), ''), 128);
    v_scenario    text := left(nullif(trim(p ->> 'scenarioId'), ''), 128);
    v_epoch       integer := geriyay_private.int(p, 'epoch');
begin
    if v_participant is null or v_scenario is null or v_epoch is null then
        raise exception 'participantId, scenarioId ve epoch zorunludur' using errcode = '22023';
    end if;

    perform pg_advisory_xact_lock(hashtext(v_participant), hashtext(v_scenario || ':' || v_epoch));
    delete from public.session_drafts
    where participant_id=v_participant and scenario_id=v_scenario and epoch=v_epoch;

    insert into public.session_records (
        client_record_id, participant_id, education_level, prior_experience, department,
        scenario_id, scenario_topic, epoch,
        time_phase1_sec, time_phase2_sec, time_phase3_sec, time_phase4_sec, total_time_sec,
        pre_confidence, loss_score, mce_score, paas_effort, epistemic_clarity,
        learner_output, root_layer, updated_schema_rule, qualitative_feedback, "timestamp",
        post_confidence, dissonance_time_sec, backprop_errors, backprop_log,
        bp_time_l3_sec, bp_time_l2_sec, bp_time_l1_sec, bp_time_l0_sec, survey_duration_sec,
        tab_switches, hidden_time_sec, device_type, scenario_order,
        away_time_sec, wall_time_sec, transition_time_sec
    ) values (
        geriyay_private.txt(p, 'clientRecordId', 200), v_participant,
        geriyay_private.txt(p, 'educationLevel', 200), geriyay_private.txt(p, 'priorExperience', 200),
        geriyay_private.txt(p, 'department', 300),
        v_scenario, geriyay_private.txt(p, 'topic', 500), v_epoch,
        geriyay_private.num(p, 'timePhase1'), geriyay_private.num(p, 'timePhase2'),
        geriyay_private.num(p, 'timePhase3'), geriyay_private.num(p, 'timePhase4'),
        geriyay_private.num(p, 'totalTimeSec'),
        geriyay_private.num(p, 'preConfidence'), geriyay_private.num(p, 'lossScore'),
        geriyay_private.num(p, 'mceScore'), geriyay_private.int(p, 'paasEffort'),
        geriyay_private.int(p, 'epistemicClarity'),
        geriyay_private.txt(p, 'learnerOutput'), geriyay_private.txt(p, 'rootLayer', 500),
        geriyay_private.txt(p, 'updatedRule'), coalesce(geriyay_private.txt(p, 'qualitativeFeedback'), ''),
        geriyay_private.txt(p, 'timestamp', 64),
        geriyay_private.num(p, 'postConfidence'), geriyay_private.num(p, 'dissonanceTimeSec'),
        geriyay_private.int(p, 'backpropErrors'), geriyay_private.txt(p, 'backpropLog', 100000),
        geriyay_private.num(p, 'bpTimeL3'), geriyay_private.num(p, 'bpTimeL2'),
        geriyay_private.num(p, 'bpTimeL1'), geriyay_private.num(p, 'bpTimeL0'),
        geriyay_private.num(p, 'surveyDurationSec'),
        coalesce(geriyay_private.int(p, 'tabSwitches'), 0), coalesce(geriyay_private.num(p, 'hiddenTimeSec'), 0),
        geriyay_private.txt(p, 'deviceType', 100), geriyay_private.txt(p, 'scenarioOrder', 200),
        geriyay_private.num(p, 'awayTimeSec'), geriyay_private.num(p, 'wallTimeSec'),
        geriyay_private.num(p, 'transitionTimeSec')
    )
    on conflict on constraint session_records_logical_key do nothing
    returning id into v_id;

    return jsonb_build_object(
        'status', 'success',
        'deduplicated', v_id is null,
        'serverTimestamp', now()
    );
end;
$$;

-- -----------------------------------------------------------------------------
-- Araştırmacı paneli (şifre her çağrıda doğrulanır)
-- -----------------------------------------------------------------------------
create or replace function public.admin_login(p_password text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
    perform geriyay_private.check_password(p_password);
    return true;
end;
$$;

create or replace function public.admin_get_sessions(p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
    perform geriyay_private.check_password(p_password);
    return coalesce(
        (select jsonb_agg(to_jsonb(r) order by r.id desc) from public.session_records r),
        '[]'::jsonb
    );
end;
$$;

create or replace function public.admin_storage_status(p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
    perform geriyay_private.check_password(p_password);
    return jsonb_build_object(
        'backend', 'supabase',
        'recordCount', (select count(*) from public.session_records),
        'participantCount', (select count(distinct participant_id) from public.session_records)
    );
end;
$$;

-- Her başlangıç ve her bilinçli mola için ayrı bir kimlik.
create table if not exists public.study_breaks (
    event_id uuid primary key,
    participant_id text not null,
    attempt_id text not null,
    kind text not null check (kind in ('start','pause')),
    scenario_id text not null,
    epoch integer not null,
    phase integer not null,
    started_at timestamptz not null,
    resumed_at timestamptz,
    received_at timestamptz not null default now(),
    check (resumed_at is null or (kind = 'pause' and resumed_at >= started_at))
);
alter table public.study_breaks enable row level security;
revoke all on public.study_breaks from public, anon, authenticated;

create or replace function public.record_study_break(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    v_code text := upper(btrim(p->>'participantId'));
begin
    if p->>'kind' = 'start' then
        if v_code is null or char_length(v_code) not between 1 and 128 then
            raise exception 'Geçersiz katılımcı kodu';
        end if;
        -- Aynı kodla eşzamanlı başvuruları tek işlem içinde sırala.
        perform pg_advisory_xact_lock(707, hashtext(v_code));
        if exists (select from public.study_breaks where event_id=(p->>'id')::uuid
                   and participant_id=v_code and kind='start' and attempt_id=p->>'attemptId') then
            return jsonb_build_object('status','started');
        end if;
        if exists (select from public.study_breaks where upper(btrim(participant_id))=v_code)
           or exists (select from public.session_drafts where upper(btrim(participant_id))=v_code)
           or exists (select from public.session_records where upper(btrim(participant_id))=v_code) then
            return jsonb_build_object('status','used');
        end if;
        p := jsonb_set(p, '{participantId}', to_jsonb(v_code));
    end if;
    insert into public.study_breaks as b
        (event_id, participant_id, attempt_id, kind, scenario_id, epoch, phase, started_at, resumed_at)
    values ((p->>'id')::uuid, left(nullif(trim(p->>'participantId'),''),128),
        left(nullif(p->>'attemptId',''),128), p->>'kind', left(p->>'scenarioId',128),
        (p->>'epoch')::integer, (p->>'phase')::integer,
        to_timestamp((p->>'startedAt')::bigint / 1000.0),
        to_timestamp((p->>'resumedAt')::bigint / 1000.0))
    on conflict (event_id) do update set resumed_at = excluded.resumed_at
    where b.resumed_at is null and excluded.resumed_at is not null
      and b.participant_id = excluded.participant_id and b.attempt_id = excluded.attempt_id
      and b.started_at = excluded.started_at and b.kind = 'pause';
    if p->>'kind' = 'start' then
        if not found then raise exception 'Geçersiz başlangıç kimliği'; end if;
        return jsonb_build_object('status','started');
    end if;
    return jsonb_build_object('status','success');
end;
$$;

-- Yeni arayüz, güncellenmemiş bir veritabanında yanlışlıkla kod ayırmasın.
create or replace function public.start_study(p jsonb)
returns jsonb language sql security definer set search_path = '' as $$
    select public.record_study_break(p || '{"kind":"start"}'::jsonb)
$$;
revoke all on function public.start_study(jsonb) from public;
grant execute on function public.start_study(jsonb) to anon, authenticated;

create or replace function public.admin_get_breaks(p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
    perform geriyay_private.check_password(p_password);
    return coalesce((select jsonb_agg(to_jsonb(t) order by participant_id) from (
        select participant_id, bool_or(kind='pause') as took_break,
            count(*) filter (where kind='pause') as break_count,
            count(resumed_at) as resume_count,
            count(*) filter (where kind='pause' and resumed_at is null) as open_count,
            coalesce(sum(extract(epoch from resumed_at - started_at)),0) as total_break_sec,
            coalesce(jsonb_agg(jsonb_build_object('attempt_id',attempt_id,'scenario_id',scenario_id,
                'epoch',epoch,'phase',phase,'started_at',started_at,'resumed_at',resumed_at,
                'duration_sec',extract(epoch from resumed_at - started_at)) order by started_at)
                filter (where kind='pause'),'[]'::jsonb) as breaks
        from public.study_breaks group by participant_id
    ) t),'[]'::jsonb);
end;
$$;

revoke all on function public.record_study_break(jsonb), public.admin_get_breaks(text) from public;
grant execute on function public.record_study_break(jsonb), public.admin_get_breaks(text) to anon, authenticated;

create or replace function public.admin_clear_data(p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    v_count bigint;
begin
    perform geriyay_private.check_password(p_password);
    delete from public.study_breaks where true;
    delete from public.session_drafts where true;
    delete from public.session_records where true;
    get diagnostics v_count = row_count;
    return jsonb_build_object('status', 'success', 'deleted', v_count);
end;
$$;

-- Yetkiler: yalnızca katılımcı ve yönetim fonksiyonları dışarıya açık; yardımcılar kapalı.
revoke all on all functions in schema geriyay_private from public, anon, authenticated;
revoke all on function public.submit_session(jsonb) from public;
revoke all on function public.admin_login(text) from public;
revoke all on function public.admin_get_sessions(text) from public;
revoke all on function public.admin_storage_status(text) from public;
revoke all on function public.admin_clear_data(text) from public;
grant execute on function public.submit_session(jsonb) to anon, authenticated;
grant execute on function public.admin_login(text) to anon, authenticated;
grant execute on function public.admin_get_sessions(text) to anon, authenticated;
grant execute on function public.admin_storage_status(text) to anon, authenticated;
grant execute on function public.admin_clear_data(text) to anon, authenticated;
