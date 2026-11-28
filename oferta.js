import turmasOficiais from "./turmas-oficiais.js";
export const oficial = {
  semestre: '2026/2',
  consulta: '27/11/2026',
  fonte: 'https://zeppelin10.ufop.br/HorarioAulas/#',
  turmas: turmasOficiais
};
const encontro = (dia, inicio, fim) => ({ dia, inicio, fim });
export const demonstracao = [
  ['BCC137', 'DEMO-A', [encontro(0,'08:20','10:00'), encontro(2,'08:20','10:00'), encontro(4,'08:20','10:00')]],
  ['BCC138', 'DEMO-A', [encontro(1,'10:10','11:50'), encontro(3,'10:10','11:50')]],
  ['BCC203', 'DEMO-A', [encontro(0,'13:30','15:10'), encontro(2,'13:30','15:10')]],
  ['MTM112', 'DEMO-A', [encontro(1,'13:30','15:10'), encontro(3,'13:30','15:10')]],
  ['BCC127', 'DEMO-A', [encontro(1,'08:20','10:00'), encontro(3,'08:20','10:00')]],
  ['BCC127', 'DEMO-B', [encontro(1,'08:20','10:00'), encontro(2,'08:20','10:00')]],
  ['BCC121', 'DEMO-A', [encontro(1,'10:10','11:50'), encontro(3,'10:10','11:50')]]
].map(([codigo, id, encontros]) => ({codigo, id, encontros, confirmada: true}));
