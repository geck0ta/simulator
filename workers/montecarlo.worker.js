import { runMonteCarlo } from "../physics/simulation.js";

self.onmessage = (e) => {
  const { params, n = 500 } = e.data;
  const result = runMonteCarlo(params, n);
  self.postMessage(result);
};
