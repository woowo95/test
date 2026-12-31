// ---------- kroken för arvet av det som bärs (steg 16.3.656, arv.ts) ----------
// Det som läggs ner och är någons som dött eller flyttat medan det bars går till den som ärver, var det än läggs: på varubordet, i
// förrådet eller på marken. Lagret laddas före arvet och anropar kroken här, som arv.ts sätter (arvDelare), så att ingen importring
// uppstår. Lagret tar en delare per nedläggning, så att allt som läggs delas jämnt efter värdet. Filen importerar inget.
type S = any; type Del = Record<string, number>;
export const arvKrok = { delare: (_s: S): ((k: string, ag: Del | undefined) => Del | undefined) => (_k, ag) => ag };
