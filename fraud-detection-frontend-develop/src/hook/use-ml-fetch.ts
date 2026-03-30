/* eslint-disable react-hooks/exhaustive-deps */
import { AxiosError } from "axios";
import { useCallback, useEffect, useState } from "react";

import mlApi from "@/ultils/ml-axios";

interface FetchReturnType<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
  refresh: () => void;
  lastUpdated?: number;
  status?: number | undefined;
}

const useMLFetch = <T>(
  url: string,
  initial?: T,
  refeshTime?: number
): FetchReturnType<T> => {
  const [data, setData] = useState<T | null>(initial || null);
  const [initialized, setInitialized] = useState<boolean>(!!initial || false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | undefined>(undefined);

  const fetch = useCallback(async () => {
    if (!url) return;
    if (!initialized) {
      setLoading(true);
    }
    try {
      const res = await mlApi.get(url);

      setData(res?.data as T);
      setStatus(res.status);
      setError(null);
      setInitialized(true);
    } catch (error) {
      setInitialized(true);
      setData(null);
      if (error instanceof AxiosError) {
        setError(error?.response?.data?.message || error?.message);
        setStatus(error.response?.status);
      } else if (typeof error === "string") setError(error);
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    fetch();

    if (refeshTime) {
      const intervalId = setInterval(fetch, refeshTime);
      return () => clearInterval(intervalId);
    }
  }, [fetch]);

  return { data, loading, error, initialized, refresh: fetch, status };
};

export default useMLFetch;
