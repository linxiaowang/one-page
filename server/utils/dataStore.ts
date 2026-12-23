import process from 'node:process'
import { del, get, put } from '@vercel/blob'

function isBlobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN)
}

function assertLocalStorageAllowed() {
  if (process.env.VERCEL) {
    throw createError({
      statusCode: 503,
      statusMessage: '分享存储未就绪，请在 Vercel 连接私有 Blob store 后重新部署',
    })
  }
}

export async function readStoredJson(key: string): Promise<unknown> {
  if (isBlobEnabled()) {
    const result = await get(key, { access: 'private', useCache: false })
    if (!result || result.statusCode !== 200)
      return null

    return JSON.parse(await new Response(result.stream).text())
  }

  assertLocalStorageAllowed()
  return await useStorage('data').getItem(key)
}

export async function writeStoredJson(key: string, value: object, options: { ttlDays?: number } = {}) {
  if (isBlobEnabled()) {
    await put(key, JSON.stringify(value), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
      ttlDays: options.ttlDays,
    })
    return
  }

  assertLocalStorageAllowed()
  await useStorage('data').setItem(key, value)
}

export async function removeStoredJson(key: string) {
  if (isBlobEnabled()) {
    await del(key)
    return
  }

  assertLocalStorageAllowed()
  await useStorage('data').removeItem(key)
}
