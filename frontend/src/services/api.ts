
export type QueryResponse = {
  question: string;
  generated_sql: string;
  result: Record<string, any>[];
  ui_plan: Record<string, any> | null;
  open_ui_dsl: string | null;
};

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'https://ask2sql-edu-backend.onrender.com'
).replace(/\/$/, '');

export const query = async (
  question: string
): Promise<QueryResponse> => {
  const response = await fetch(`${API_URL}/api/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question }),
  });

  const responseText = await response.text();

  let data: any;

  try {
    data = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new Error(
      `Invalid backend response. HTTP Status: ${response.status}`
    );
  }

  if (!response.ok) {
    throw new Error(
      data?.detail ||
      data?.message ||
      `Request failed: ${response.status}`
    );
  }

  if (!data) {
    throw new Error('Backend returned an empty response.');
  }

  return data as QueryResponse;
};
