export type QueryResponse = {
  question: string;
  generated_sql: string;
  result: Record<string, any>[];
  ui_plan: Record<string, any> | null;
  open_ui_dsl: string | null;
};

export const query = async (question: string): Promise<QueryResponse> => {
  const response = await fetch('/api/query', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ question })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || 'Query request failed');
  }

  return response.json();
};
