// Project Pages serves /DeepBag/, while Metro and native builds use the default root.
module.exports = ({ config }) => {
  const baseUrl = process.env.DEEPBAG_BASE_URL;
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config;
};
