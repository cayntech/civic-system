// Consume the file in the response handler so Redux stores only null, never a Blob.
export const excelDownloadHandler = (filename: string) => async (response: Response) => {
    if (!response.ok) {
        const text = await response.text();
        try { return JSON.parse(text); } catch { return { message: text || 'Excel export failed' }; }
    }
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return null;
};
