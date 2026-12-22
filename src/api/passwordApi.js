import axiosInstance from "./axiosInstance";

export const PASSWORD_DEMOS = Object.freeze([
  Object.freeze({
    id: "weak",
    value: "123456",
    label: "Short numeric sample",
  }),
  Object.freeze({
    id: "pattern",
    value: "Password123!",
    label: "Common pattern sample",
  }),
  Object.freeze({
    id: "moderate",
    value: "CyberShield@2026",
    label: "Medium-length sample",
  }),
  Object.freeze({
    id: "long",
    value: "rainy-orbit-cobalt-harbor",
    label: "Long passphrase sample",
  }),
]);

export const analyzeSamplePassword = async (
  sampleId,
  options = {}
) => {
  const sample = PASSWORD_DEMOS.find(
    (item) => item.id === sampleId
  );

  if (!sample) {
    throw new Error("Choose a predefined sample");
  }

  const response = await axiosInstance.post(
    "/password/analyze",
    { password: sample.value },
    options
  );

  return response.data;
};
