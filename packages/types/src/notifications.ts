export interface NovaNotification {
  id: string;
  appId: string;
  title: string;
  body: string;
  read: boolean;
  actions: Array<{ id: string; label: string }>;
  createdAt: string;
}
