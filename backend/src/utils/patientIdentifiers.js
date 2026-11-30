export function getPatientSequenceKey(hospitalId, date = new Date()) {
  const month = `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${hospitalId}:patient:${month}`;
}

export function formatUHID(hospitalCode, date, sequence) {
  const month = `${String(date.getUTCFullYear()).slice(-2)}${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${hospitalCode}-${month}-${String(sequence).padStart(6, "0")}`;
}
