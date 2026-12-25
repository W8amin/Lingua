// Une invocation de test choisit son port ; le défaut historique reste inchangé.
export function testPort(value=process.env.LINGUA_TEST_PORT ?? '4173') {
 if (!/^\d+$/.test(String(value)) || Number(value)<1024 || Number(value)>65535) throw new Error('LINGUA_TEST_PORT invalide');
 return Number(value);
}
export const testOrigin=()=>`http://127.0.0.1:${testPort()}`;
