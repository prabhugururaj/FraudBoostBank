/* eslint-disable react-hooks/exhaustive-deps */
import { AxiosError } from "axios";
import { useCallback, useEffect, useState } from "react";

import api from "@/ultils/axios";

interface FetchReturnType<T> {
  data: T[];
  total: number;
  loading: boolean;
  error: string | null;

  refresh: () => void;
  lastUpdated?: number;
  status?: number | undefined;
}

const useFetchList = <T>(
  url: string,
  initial?: T[],
  refeshTime?: number
): FetchReturnType<T> => {
  const [data, setData] = useState<T[]>(initial || []);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | undefined>(undefined);

  const fetch = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    try {
      const res = await api.get(url);

      setData(res?.data?.items as T[]);
      setTotal(res?.data?.total || 0);
      setStatus(res.status);
      setError(null);
    } catch (error) {
      setData([]);
      setTotal(0);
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

  return { data, total, loading, error, refresh: fetch, status };
};

export default useFetchList;
