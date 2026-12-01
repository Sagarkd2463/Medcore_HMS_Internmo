// GENERATE PATIENT CODE
export const generatePatientCode = () => {
  const year = new Date().getFullYear();

  const randomCode = crypto.randomBytes(3).toString("hex").toUpperCase();

  return `PAT-${year}-${randomCode}`;
};