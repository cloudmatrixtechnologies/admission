
let awsProviderPromise;

async function getAwsProvider() {
    if (!awsProviderPromise) {
        awsProviderPromise = import("./awsDocumentStorage.mjs");
    }

    return awsProviderPromise;
}

export async function uploadOriginalDocument(options) {
    const provider = await getAwsProvider();

    return provider.uploadOriginalDocument(options);
}

export async function checkOriginalDocument(options) {
    const provider = await getAwsProvider();

    return provider.checkOriginalDocument(options);
}

export async function generateOriginalViewUrl(options) {
    const provider = await getAwsProvider();

    return provider.generateOriginalViewUrl(options);
}

export async function generateOriginalDownloadUrl(options) {
    const provider = await getAwsProvider();

    return provider.generateOriginalDownloadUrl(options);
}
export async function getOriginalDocumentStream(options) {
    const provider = await getAwsProvider();

    return provider.getOriginalDocumentStream(options);
}
export async function deleteDocumentAsset(options) {
    const provider = await getAwsProvider();

    return provider.deleteDocumentAsset(options);
}
