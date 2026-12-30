/** A client-side, in-document confirmation channel. Never invoke browser confirm(). */
type DialogActions = { cancel: string; accept: string; danger?: boolean };
type DialogIntent = 'delete' | 'discard' | 'restore' | 'overwrite';
type DialogDetail = string | { path:string[]; text:string };
type DialogRequest = { id: number; message: string; details?: DialogDetail[]; actions?: DialogActions };
let serial = 0;
const pending = new Map<number, (accepted: boolean) => void>();

export function useAppDialog() {
  const { t } = useUiLocale();
  const current = useState<DialogRequest | null>('eternalia-dialog', () => null);
  function resolve(accepted: boolean) {
    const request = current.value;
    if (!request) return;
    current.value = null;
    const done = pending.get(request.id);
    pending.delete(request.id);
    done?.(accepted);
  }
  function confirm(message: string, details?: readonly DialogDetail[], intent?: DialogIntent | DialogActions): Promise<boolean> {
    if (!import.meta.client) return Promise.resolve(false);
    // Do not lose an unresolved request when another action triggers a dialog.
    if (current.value) return Promise.resolve(false);
    const actions = typeof intent === 'string' ? {
      cancel: t('dialogCancel'),
      accept: t(({delete:'dialogDelete',discard:'dialogDiscard',restore:'dialogRestore',overwrite:'dialogOverwrite'} as const)[intent]),
      danger: intent === 'delete' || intent === 'discard' || intent === 'overwrite',
    } : intent;
    const id = ++serial;
    current.value = { id, message, details: details ? [...details] : undefined,
      actions: actions ? { ...actions } : undefined };
    return new Promise<boolean>(resolve => { pending.set(id, resolve); });
  }
  return { current, confirm, resolve };
}
