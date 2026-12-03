
// The landing page is public, so keep the result for a minute instead of

import { getPublicSchoolStats } from "../models/publicStattsModel.js";

// querying the database on every visit.
const CACHE_MS = 60 * 1000;

let cachedStats = null;
let cachedAt = 0;

export const getPublicSchoolStats_handuller = async () => {
    if (cachedStats && Date.now() - cachedAt < CACHE_MS) {
        return cachedStats;
    }

    cachedStats = await getPublicSchoolStats();
    cachedAt = Date.now();

    return cachedStats;
};