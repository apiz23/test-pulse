export interface Environment {
  id: string;
  name: string;
  variables: Record<string, string>;
  created_at: string;
  updated_at: string;
}
