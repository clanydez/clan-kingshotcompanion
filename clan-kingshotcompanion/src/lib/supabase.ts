import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://qxqrrtbxixpdxlvzitze.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_1Bg8rJVgn5kM9lUkBLB0xg__MxV6w7S";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
