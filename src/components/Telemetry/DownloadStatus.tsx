import type useTelemetryDownloader from "../../utils/hooks/useTelemetryDownloader";
export function DownloadStatus({
  transfer,
}: {
  transfer: ReturnType<typeof useTelemetryDownloader>;
}) {
  const { status, percent, stopDownload } = transfer;
  if (!status) return null;
  return (
    <div className="download-status" role={status === "failure" ? "alert" : "status"}>
      {status === "loading" ? (
        <>
          <progress max={100} value={percent} />
          {percent === undefined ? "Downloading…" : percent + "%"}
          <button type="button" onClick={stopDownload}>
            Stop download
          </button>
        </>
      ) : status === "failure" ? (
        "Download failed. Try again."
      ) : status === "success" ? (
        "Download complete"
      ) : (
        "Download cancelled"
      )}
    </div>
  );
}
