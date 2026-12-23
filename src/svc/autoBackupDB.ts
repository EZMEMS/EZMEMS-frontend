// Only the directory handle preference belongs to the dialog. No file access or scheduling.
export async function backupDirectory(
  handle?: FileSystemDirectoryHandle,
): Promise<FileSystemDirectoryHandle | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("backup-db", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("directory")) db.createObjectStore("directory");
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Backup preferences unavailable"));
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction("directory", handle ? "readwrite" : "readonly");
        const store = tx.objectStore("directory");
        const operation = handle ? store.put(handle, "chosen") : store.get("chosen");
        tx.oncomplete = () => resolve(handle ?? operation.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}
export function pickDirectory(previous?: FileSystemDirectoryHandle) {
  const browser = window as Window & {
    showDirectoryPicker?: (options: {
      id: string;
      mode: "readwrite";
      startIn: FileSystemDirectoryHandle | string;
    }) => Promise<FileSystemDirectoryHandle>;
  };
  return browser.showDirectoryPicker?.({
    id: "auto-backup-dir",
    mode: "readwrite",
    startIn: previous ?? "documents",
  });
}
