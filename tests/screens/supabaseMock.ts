// A small stand-in for the Supabase client used by screen tests.
// `from(table)` returns a chainable query that resolves to whatever `setTable(table, result)` stored.

type Result = { data?: unknown; error?: unknown; count?: number | null };

const tables: Record<string, Result> = {};

export function setTable(table: string, result: Result) {
  tables[table] = result;
}

export function resetSupabase() {
  for (const key of Object.keys(tables)) delete tables[key];
  supabase.rpc.mockReset().mockResolvedValue({ data: null, error: null });
  supabase.auth.signInWithPassword.mockReset().mockResolvedValue({ data: {}, error: null });
  supabase.auth.signUp.mockReset().mockResolvedValue({ data: { user: { identities: [{}] } }, error: null });
  supabase.auth.signOut.mockReset().mockResolvedValue({ error: null });
  supabase.auth.resend.mockReset().mockResolvedValue({ error: null });
}

function query(table: string) {
  const result = () => tables[table] ?? { data: [], error: null };
  const chain: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'neq', 'not', 'in', 'gte', 'lte', 'order', 'range', 'limit']) {
    chain[m] = () => chain;
  }
  chain.single = () => Promise.resolve(result());
  chain.maybeSingle = () => Promise.resolve(result());
  chain.then = (resolve: (r: Result) => unknown, reject?: (e: unknown) => unknown) =>
    Promise.resolve(result()).then(resolve, reject);
  return chain;
}

export const supabase = {
  from: jest.fn((table: string) => query(table)),
  rpc: jest.fn(),
  auth: {
    signInWithPassword: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
    resend: jest.fn(),
  },
};

export const PHOTO_BUCKET = 'pair-photos';

resetSupabase();
