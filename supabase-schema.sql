-- Supabase Dashboard > SQL Editor에서 실행하세요

create table prompts (
  id uuid primary key default gen_random_uuid(),
  title text,
  positive_prompt text,
  positive_prompt_ko text,
  negative_prompt text,
  negative_prompt_ko text,
  tool text,
  tags text[],
  notes text,
  is_favorite boolean default false,
  created_at timestamptz default now()
);

-- 기존 테이블에 컬럼 추가하는 경우 (이미 테이블이 있다면 아래 실행)
-- alter table prompts add column if not exists positive_prompt_ko text;
-- alter table prompts add column if not exists negative_prompt_ko text;

create table prompt_images (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid references prompts(id) on delete cascade,
  storage_path text not null,
  sort_order int default 0
);

create table comp_cards (
  id uuid primary key default gen_random_uuid(),
  model_name text not null,
  agency text,
  tags text[],
  notes text,
  created_at timestamptz default now()
);

create table comp_card_images (
  id uuid primary key default gen_random_uuid(),
  comp_card_id uuid references comp_cards(id) on delete cascade,
  storage_path text not null,
  sort_order int default 0
);

create table quick_prompts (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  content text not null,
  type text not null check (type in ('positive', 'negative')),
  tool text,
  usage_count int default 0,
  created_at timestamptz default now()
);

-- Storage 버킷 (Dashboard > Storage에서 수동으로 생성하거나 아래 실행)
-- insert into storage.buckets (id, name, public) values ('prompt-images', 'prompt-images', true);
-- insert into storage.buckets (id, name, public) values ('comp-card-images', 'comp-card-images', true);
