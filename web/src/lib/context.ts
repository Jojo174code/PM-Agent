import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { isoDate } from "./utils";

/** Current project, view and status date, all kept in the URL. */
export function useProjectCtx() {
  const { pid, view = "overview" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const asOf = params.get("asOf") ?? isoDate(new Date());
  return {
    pid, view, asOf,
    setAsOf: (d: string) => setParams((p) => { p.set("asOf", d); return p; }),
    go: (v: string, id = pid) => navigate(`/p/${id}/${v}?asOf=${asOf}`),
    openProject: (id: string, date?: string) => navigate(`/p/${id}/overview?asOf=${date ?? asOf}`),
  };
}
