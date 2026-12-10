-- 011: bring-your-own AI key for more providers. Additive and safe to re-run.
-- Writers may now pick Groq, Gemini, OpenRouter, OpenAI, Anthropic, Mistral, DeepSeek, xAI or any
-- OpenAI-compatible service (with its own base URL). Keys stay encrypted in ai_key_encrypted as before.

alter table public.profiles drop constraint if exists profiles_ai_provider_check;
alter table public.profiles add constraint profiles_ai_provider_check
  check (ai_provider in ('groq', 'gemini', 'openrouter', 'openai', 'anthropic', 'mistral', 'deepseek', 'xai', 'custom'));

-- Only used when ai_provider = 'custom': the service's https base URL (checked on the server before use).
alter table public.profiles add column if not exists ai_base_url text;
