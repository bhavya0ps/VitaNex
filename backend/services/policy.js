export const fields = {
  hospital: ["Beds", "ICU", "Doctors", "Staff", "Ventilators", "CT"],
  blood: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
  transplant: ["Coordinators"],
};
const fail = () => {
  throw new RangeError("Invalid request");
};
export const check = (x) => {
  if (!x) fail();
};
export const str = (x) => {
  check(typeof x === "string" && x.length <= 1200 && !x.includes("\0"));
  return x;
};
