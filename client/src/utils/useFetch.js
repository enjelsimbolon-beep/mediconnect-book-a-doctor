import { useCallback, useEffect, useState } from "react";
import api, { errorText } from "./api";

// GET data + loading/error state, used by every list page
export default function useFetch(url) {
  const [state, setState] = useState({ loading: true });

  const reload = useCallback(async () => {
    try {
      const { data } = await api.get(url);
      setState({ data: data.data, body: data });
    } catch (error) {
      setState({ error: errorText(error) });
    }
  }, [url]);

  useEffect(() => {
    let current = true;
    setState((s) => ({ ...s, loading: true }));
    api
      .get(url)
      .then(({ data }) => current && setState({ data: data.data, body: data }))
      .catch((error) => current && setState({ error: errorText(error) }));
    return () => { current = false; }; // ignore an old response when the filter has changed
  }, [url]);

  return { ...state, reload };
}
