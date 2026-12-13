import api from "../api";
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { CardComponent } from "../components/card";
import type { EditableContentItem } from "../components/createContentModel";
import axios from "axios";

interface SharedBrain {
    username?: string;
    content: EditableContentItem[];
}

export default function BrainPage() {
    const { link } = useParams<{ link: string }>();
    const [data, setData] = useState<SharedBrain | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        async function fetchData() {
            if (!link) {
                setError("No link provided");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError(null);
                const response = await api.get<SharedBrain>(`/app/v1/brain/${encodeURIComponent(link)}`, { signal: controller.signal });
                if (!controller.signal.aborted) setData(response.data);
            } catch (error) {
                if (!controller.signal.aborted) {
                    const missing = axios.isAxiosError(error) && error.response?.status === 404;
                    setError(missing ? "This share link is no longer available." : "Failed to load brain page data");
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void fetchData();
        return () => controller.abort();
    }, [link]);
    
    return (
        <>
        <div className="theme-page min-h-screen p-6" >
            {/*page component mei data given */}
            <Page data={data} loading={loading} error={error} />
        </div>
        </>
    );
}
// page component defination
interface PageProps {
    data: SharedBrain | null;
    loading: boolean;
    error: string | null;
}

const Page = ({ data, loading, error }: PageProps) => {
    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="text-xl">Loading brain page...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="text-xl theme-alert-error">{error}</div>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="text-xl">No data available</div>
            </div>
        );
    }

    return (
        <div className=" ">
            <div className="mb-6">
                <h1 className="text-3xl font-bold mb-2">Welcome!</h1>
                <p className="text-lg text-text-secondary">
                    You are viewing {data.username || 'a user'}'s brain
                </p>
            </div>

            <div className="flex items-center justify-center">

              <div className="grid grid-cols-1 lg:grid-cols-3 sm:grid-cols-2 gap-5">
                  {data.content && data.content.length > 0 ? (
                      data.content.map((item) => (
                          <CardComponent 
                              key={item._id} 
                              type={item.type}
                              heading={item.title}
                              tags={item.tags || []}
                              url={item.link}
                              description={item.description}
                          />
                      ))
                  ) : (
                      <div className="col-span-full text-center text-text-secondary">
                          No content available in this brain.
                      </div>
                  )}
              </div>
            </div>
        </div>
    );
}
