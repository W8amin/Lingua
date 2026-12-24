// Coordonne les opérations critiques entre onglets d'un même environnement.
export function examLock(manager, namespace = '', timeoutMs = 5000) {
  const name = `lingua:${namespace}:pilot-write`;
  const supported = typeof manager?.request === 'function';
  return {supported, async run(operation) {
    if (!supported) throw new Error('Verrouillage indisponible : utilise un navigateur récent.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await manager.request(name, {mode:'exclusive', signal:controller.signal}, async lock => {
        clearTimeout(timer);
        if (!lock) throw new Error('Verrou indisponible.');
        // Relire la sauvegarde et effectuer toute la mutation dans ce callback.
        return await operation();
      });
    } finally { clearTimeout(timer); }
  }};
}
