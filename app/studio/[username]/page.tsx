"use client"

import {
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import { useParams } from "next/navigation"
import { CodeEditor } from "@/components/code-editor"
import EditorContent1 from "@/components/EditorContent1"
import DesignToolSidebar from "@/components/DesignToolSidebar"
import { CheckCircle2, ExternalLink, Pencil, Users } from "lucide-react"

type WebsiteTemplate = {
  id: number
  code: string
  code_script: string
  code_data: string
  subcategory?: string
}

type Message = {
  role:
    | "user"
    | "assistant"

  content: string

  error?: boolean

  responseTimeMs?: number

  template?: WebsiteTemplate

  draft?: {
    language: string
    template: WebsiteTemplate
  }

  templates?: WebsiteTemplate[]

  query?: string

  button?: {
    label: string
    url: string
  }

  liveUrl?: string

  liveMessage?: string
  editorUrl?: string

  responseType?:
    | "website_template"
    | "template_search"
    | "chat"
    | "website_draft"
    | "publish"
  isEditedTemplate?: boolean
}

const examples = [
  "get the first website template",
  "fetch a random website template",
  "find an apartment listing website",
  "I want more enquiries for my real-estate agency",
]

async function reserveDailyAIUsage(): Promise<{ premium: boolean }> {
  const response = await fetch("/api/ai/usage", {
    method: "POST",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-cache",
    },
    body: JSON.stringify({ action: "reserve" }),
  })
  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(data?.error || "Unable to reserve daily AI usage.")
  }

  return { premium: Boolean(data?.premium) }
}

async function releaseDailyAIUsage(): Promise<void> {
  try {
    const response = await fetch("/api/ai/usage", {
      method: "DELETE",
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    })

    if (!response.ok) {
      console.error("Failed to release AI usage reservation.")
    }
  } catch (error) {
    console.error("Failed to release AI usage reservation:", error)
  }
}

export default function Page() {
  const [message, setMessage] =
    useState("")

  const [history, setHistory] =
    useState<Message[]>([])

  const [loading, setLoading] =
    useState(false)

  const [dark, setDark] =
    useState(false)

  const [previewModalTemplate, setPreviewModalTemplate] =
    useState<WebsiteTemplate | null>(null)
  const [contentEditorTemplate, setContentEditorTemplate] =
    useState<WebsiteTemplate | null>(null)
  const [isPreviewModalVisible, setIsPreviewModalVisible] =
    useState(false)

  const params = useParams<{ username: string }>()
  const username = params?.username || ""

  const endRef =
    useRef<HTMLDivElement>(null)
  const previewModalCloseTimer =
    useRef<ReturnType<typeof setTimeout> | null>(null)

  const closePreviewModal = useCallback(() => {
    setIsPreviewModalVisible(false)
    if (previewModalCloseTimer.current) {
      clearTimeout(previewModalCloseTimer.current)
    }
    previewModalCloseTimer.current = setTimeout(() => {
      setPreviewModalTemplate(null)
      previewModalCloseTimer.current = null
    }, 650)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      dark,
    )

    return () => {
      document.documentElement.classList.remove(
        "dark",
      )
    }
  }, [dark])

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: "smooth",
    })
  }, [history, loading])

  useEffect(() => {
    if (!previewModalTemplate) {
      return
    }

    const frame = window.requestAnimationFrame(() => {
      setIsPreviewModalVisible(true)
    })
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closePreviewModal()
      }
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [closePreviewModal, previewModalTemplate])

  useEffect(
    () => () => {
      if (previewModalCloseTimer.current) {
        clearTimeout(previewModalCloseTimer.current)
      }
    },
    [],
  )

  async function search(
    event?: FormEvent<HTMLFormElement>,
  ) {
    event?.preventDefault()

    const value =
      message.trim()

    if (!value || loading) {
      return
    }

    setMessage("")

    setHistory((current) => [
      ...current,

      {
        role: "user",
        content: value,
      },
    ])

    setLoading(true)
    const requestStartedAt = performance.now()
    let usageReserved = false

    try {
      const reservation = await reserveDailyAIUsage()
      usageReserved = !reservation.premium

      const response =
        await fetch(
          "/api/unsplash-agent-one",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              message: value,

              username,

              history:
                history.map(
                  ({
                    role,
                    content,
                    template,
                    draft,
                  }) => ({
                    role,
                    content,
                    ...((template ?? draft?.template)
                      ? { template: template ?? draft?.template }
                      : {}),
                  }),
                ),
            }),
          },
        )

      const data =
        await response.json()

      if (
        !response.ok ||
        !data.ok
      ) {
        throw new Error(
          data.error ||
            "Something went wrong.",
        )
      }

      usageReserved = false

      let assistantMessage: Message

      if (data.type === "publish") {
        const publishedLiveUrl =
          typeof data.liveUrl === "string"
            ? new URL(data.liveUrl, window.location.origin).href
            : new URL(
                `/${encodeURIComponent(username)}`,
                window.location.origin,
              ).href

        assistantMessage = {
          role: "assistant",
          content: "Your website is now live!",
          liveUrl: publishedLiveUrl,
          editorUrl:
            typeof data.editorUrl === "string"
              ? data.editorUrl
              : `/edit_new/${encodeURIComponent(username)}`,
          responseType: "publish",
        }
      }
      else if (data.type === "website_draft") {
        const draft = data.draft
        if (
          !draft ||
          typeof draft.html !== "string" ||
          typeof draft.script !== "string" ||
          typeof draft.data !== "string" ||
          typeof draft.language !== "string"
        ) {
          throw new Error("The translated website draft was incomplete.")
        }

        assistantMessage = {
          role: "assistant",
          content:
            data.reply ||
            `Here is the translated website draft in ${draft.language}.`,
          draft: {
            language: draft.language,
            template: {
              id: 0,
              code: draft.html,
              code_script: draft.script,
              code_data: draft.data,
              subcategory: draft.language,
            },
          },
          responseType: "website_draft",
        }
      }

      /**
       * ------------------------------------------
       * SINGLE WEBSITE TEMPLATE
       * ------------------------------------------
       */
      else if (
        data.type ===
        "website_template"
      ) {
        const template =
          data.template

        let content =
          "Here is the website template."

        if (
          data.operation ===
          "first"
        ) {
          content =
            `Here is the first website template (ID ${template?.id}).`
        }

        if (
          data.operation ===
          "random"
        ) {
          content =
            `Here is a random website template (ID ${template?.id}).`
        }

        if (
          data.operation ===
          "id"
        ) {
          content =
            `Here is website template ${template?.id}.`
        }

        if (
          data.operation === "edit_recent" ||
          data.operation === "edit_id"
        ) {
          content =
            `Here is the edited website template (ID ${template?.id}).`
        }

        assistantMessage = {
          role: "assistant",

          content:
            typeof data.reply === "string" &&
            data.reply.trim()
              ? data.reply.trim()
              : content,

          template,
          isEditedTemplate:
            data.operation === "edit_recent" ||
            data.operation === "edit_id",

          responseType:
            "website_template",
        }
      }

      /**
       * ------------------------------------------
       * SEARCH RESULTS
       * ------------------------------------------
       */
      else if (
        data.type ===
        "template_search"
      ) {
        const templates =
          data.templates ?? []

        assistantMessage = {
          role: "assistant",

          content:
            `I found ${templates.length} matching website template${templates.length === 1 ? "" : "s"} for "${data.query}".`,

          templates,

          query:
            data.query,

          responseType:
            "template_search",
        }
      }

      /**
       * ------------------------------------------
       * CHAT
       * ------------------------------------------
       */
      else {
        assistantMessage = {
          role: "assistant",

          content:
            data.reply ||
            "I'm here to help.",

          responseType:
            "chat",
        }
      }

      assistantMessage.responseTimeMs = Math.round(
        performance.now() - requestStartedAt,
      )

      setHistory((current) => [
        ...current,
        assistantMessage,
      ])
    } catch (error) {
      if (usageReserved) {
        await releaseDailyAIUsage()
      }

      setHistory((current) => [
        ...current,

        {
          role: "assistant",

          content:
            error instanceof Error
              ? error.message
              : "Request failed.",

          error: true,

          responseTimeMs: Math.round(
            performance.now() - requestStartedAt,
          ),

          responseType:
            "chat",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setHistory([])
    setMessage("")
  }

  return (
    <main className="min-h-screen bg-[#fafafa] text-zinc-800 antialiased transition-colors duration-200 dark:bg-zinc-950 dark:text-zinc-100">

      <DesignToolSidebar />

      {/* ---------------------------------------- */}
      {/* CONTROLS */}
      {/* ---------------------------------------- */}

      <div className="fixed right-5 top-5 z-50 flex items-center gap-2 sm:right-6 sm:top-6">

        <button
          onClick={reset}
          title="New chat"
          aria-label="New chat"
          className="grid size-10 place-items-center rounded-xl border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <span className="text-xl leading-none">
            +
          </span>
        </button>

        <button
          onClick={() =>
            setDark(
              (value) => !value,
            )
          }
          title="Toggle dark mode"
          aria-label="Toggle dark mode"
          className="grid size-10 place-items-center rounded-xl border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <span className="text-sm">
            {dark ? "☼" : "☾"}
          </span>
        </button>

      </div>

      {/* ---------------------------------------- */}
      {/* CONTENT */}
      {/* ---------------------------------------- */}

      <section className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-between px-4 pb-36 pt-24 sm:px-6 xl:ml-60 xl:mr-0 xl:w-[calc(100%-15rem)] xl:max-w-none">

        {history.length === 0 ? (

          <div className="my-auto flex flex-col items-center justify-center text-center">

            <div className="rounded-2xl bg-black px-8 py-4 font-mono text-3xl font-black tracking-wider text-white shadow-lg dark:bg-white dark:text-black sm:text-4xl">
              7Wingz
            </div>

            <p className="mt-5 max-w-md text-sm leading-6 text-zinc-500 dark:text-zinc-400">
              Describe your business, project, or goal, and I’ll create a
              website draft to help you move it forward.
            </p>

          </div>

        ) : (

          <div className="w-full max-w-3xl space-y-7 text-sm leading-relaxed sm:text-base">

            {history.map(
              (item, index) => (

                <div
                  key={`${item.role}-${index}`}
                  className={`flex ${
                    item.role ===
                    "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >

                  {item.role ===
                  "user" ? (

                    <div className="max-w-[85%] rounded-2xl bg-black px-5 py-2.5 text-sm font-semibold text-white shadow-sm dark:bg-white dark:text-black">
                      {item.content}
                    </div>

                  ) : (

                    <div
                      className={`w-full py-2 ${
                        history[index - 1]?.role === "user"
                          ? "mt-3 border-t border-zinc-200 pt-5 dark:border-zinc-800"
                          : ""
                      } ${
                        item.error
                          ? "font-mono text-xs text-red-500"
                          : "text-zinc-700 dark:text-zinc-200"
                      }`}
                    >

                      {history[index - 1]?.role === "user" && (
                        <div className="mb-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                          <span>Response</span>
                          <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                        </div>
                      )}

                      {item.responseType === "publish" && item.liveUrl ? (
                        <div className="mb-5 space-y-1 text-sm">
                          <div className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
                            <CheckCircle2
                              aria-hidden="true"
                              className="h-4 w-4 shrink-0 fill-emerald-500 text-white"
                            />
                            <span>Your website is now live!</span>
                          </div>
                          <p className="text-zinc-600 dark:text-zinc-300">
                            It has been published to{" "}
                            <a
                              href={item.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-zinc-900 underline decoration-zinc-400 underline-offset-2 dark:text-zinc-100"
                            >
                              {item.liveUrl}
                            </a>{" "}
                            and is accessible to everyone.
                          </p>
                          {item.responseTimeMs !== undefined && (
                            <p className="text-xs text-zinc-400 dark:text-zinc-500">
                              Response time:{" "}
                              {item.responseTimeMs < 1000
                                ? `${item.responseTimeMs} ms`
                                : `${(item.responseTimeMs / 1000).toFixed(1)} s`}
                            </p>
                          )}

                          <ul className="space-y-1 pt-1 text-zinc-600 dark:text-zinc-300">
                            {[
                              "HTTPS enabled (secure connection)",
                              "Mobile optimised",
                              "Basic SEO settings configured (title, description, sitemap)",
                              "Enquiry form submissions are collected",
                            ].map((feature) => (
                              <li key={feature} className="flex items-start gap-2">
                                <CheckCircle2
                                  aria-hidden="true"
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-emerald-500 text-white"
                                />
                                <span>{feature}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="flex flex-wrap gap-2 pt-2">
                            <a
                              href={item.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                            >
                              <ExternalLink aria-hidden="true" className="h-4 w-4" />
                              View Live Website
                            </a>
                            <a
                              href={`/dashboard/${encodeURIComponent(username)}`}
                              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <Users aria-hidden="true" className="h-4 w-4" />
                              Manage Enquiries
                            </a>
                            <a
                              href={item.editorUrl || `/edit_new/${encodeURIComponent(username)}`}
                              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <Pencil aria-hidden="true" className="h-4 w-4" />
                              Edit Website
                            </a>
                          </div>
                        </div>
                      ) : (
                        <p className="mb-4">
                          {item.content}
                        </p>
                      )}

                      {item.responseTimeMs !== undefined &&
                        item.responseType !== "publish" && (
                        <p className="-mt-2 mb-4 text-xs text-zinc-400 dark:text-zinc-500">
                          Response time:{" "}
                          {item.responseTimeMs < 1000
                            ? `${item.responseTimeMs} ms`
                            : `${(item.responseTimeMs / 1000).toFixed(1)} s`}
                        </p>
                      )}

                      {item.button && item.responseType !== "publish" && (
                        <a
                          href={item.button.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mb-5 inline-flex items-center rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                        >
                          {item.button.label}
                        </a>
                      )}

                      {item.liveUrl && item.responseType !== "publish" && (
                        <div className="mb-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900">
                          <p className="text-sm text-zinc-600 dark:text-zinc-300">
                            Use this link to access your site:
                          </p>
                          <a
                            href={item.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 block break-all text-sm font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-500 dark:text-blue-400"
                          >
                            {item.liveUrl}
                          </a>
                          {item.liveMessage && (
                            <p className="mt-3 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
                              {item.liveMessage.replace(
                                "Use this link to access your site. ",
                                "",
                              )}
                            </p>
                          )}
                        </div>
                      )}

                      {item.template && (
                        <>
                          <TemplateCard
                            template={
                              item.template
                            }
                            isEdited={item.isEditedTemplate}
                          />
                          <p className="mt-4 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
                            If you want to edit the layout, tell me and I can adapt it to your business idea or change the language while keeping the layout and style intact. If you like it and want to publish it, simply say "publish" and I will publish it for you.{" "}
                            For simple content edits, click{" "}
                            <button
                              type="button"
                              onClick={() =>
                                setContentEditorTemplate(item.template ?? null)
                              }
                              className="font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                            >
                              edit
                            </button>.
                          </p>
                        </>
                      )}

                      {item.draft && (
                        <div className="mb-5 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                                Translated website draft
                              </div>
                              <div className="mt-1 text-sm font-semibold">
                                {item.draft.language} version
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewModalTemplate(item.draft?.template ?? null)
                              }
                              className="rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                            >
                              Open in Editor
                            </button>
                          </div>
                          <div className="p-5">
                            <TemplatePreview template={item.draft.template} />
                          </div>
                        </div>
                      )}

                      {item.templates &&
                        item.templates
                          .length >
                          0 && (
                          <div>
                            <TemplateList
                              templates={
                                item.templates
                              }
                            />
                            <p className="mt-4 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
                              Tell me which business idea or language you want, and I can customize the template while keeping its layout and style intact. Say "publish" when you are ready to publish it.
                            </p>
                          </div>
                        )}

                    </div>

                  )}

                </div>

              ),
            )}

            {loading && (
              <div className="flex justify-start">
                <div
                  className="h-4 w-24 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800"
                  aria-label="Loading"
                />
              </div>
            )}

            <div ref={endRef} />

          </div>

        )}

      </section>

      {/* ---------------------------------------- */}
      {/* INPUT */}
      {/* ---------------------------------------- */}

      <div className="fixed bottom-16 left-0 right-0 z-40 flex flex-col items-center bg-gradient-to-t from-[#fafafa] via-[#fafafa] p-4 to-transparent dark:from-zinc-950 dark:via-zinc-950 xl:bottom-0 xl:left-60">

        <form
          onSubmit={search}
          className="flex w-full max-w-2xl items-center gap-2 rounded-2xl border border-zinc-200/80 bg-white p-2 shadow-sm transition-shadow focus-within:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
        >

          <div className="border-r border-zinc-100 pr-3 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
            Templates
          </div>

          <label
            htmlFor="website-template-request"
            className="sr-only"
          >
            Describe your business, project, or goal
          </label>

          <input
            id="website-template-request"
            value={message}
            onChange={(event) =>
              setMessage(
                event.target.value,
              )
            }
            placeholder="Describe your business, project, or goal"
            maxLength={1000}
            className="min-h-10 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-zinc-400"
          />

          <button
            type="submit"
            disabled={
              loading ||
              !message.trim()
            }
            aria-label="Send"
            className="grid size-10 place-items-center rounded-xl bg-black text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-white dark:text-black"
          >
            <span className="text-lg">
              ↑
            </span>
          </button>

        </form>

        {history.length === 0 && (
          <div className="mt-3 flex max-w-2xl flex-wrap justify-center gap-2 text-xs text-zinc-500">
            <span className="mr-1 py-1.5">
              Try an idea:
            </span>

            {examples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setMessage(example)}
                className="rounded-full border border-zinc-200 px-3 py-1.5 transition hover:border-zinc-500 dark:border-zinc-800 dark:hover:border-zinc-500"
              >
                {example}
              </button>
            ))}
          </div>
        )}

      </div>

      {previewModalTemplate && (
        <div
          className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0 ${
            isPreviewModalVisible ? "opacity-100" : "opacity-0"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen editor for website template ${previewModalTemplate.id}`}
        >
          <div
            className={`h-full w-full origin-center transition-[transform,opacity,border-radius] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0 ${
              isPreviewModalVisible
                ? "translate-y-0 scale-100 rounded-none opacity-100"
                : "translate-y-5 scale-[0.96] rounded-2xl opacity-80"
            }`}
          >
            <CodeEditor
              key={previewModalTemplate.id}
              username={username}
              initialContent={{
                html: buildPreviewDocument(previewModalTemplate),
                script: "",
                data: "",
              }}
              onClose={closePreviewModal}
              disableDataInjection
              disableTemplateLoad
            />
          </div>
        </div>
      )}

      {contentEditorTemplate && (
        <div
          className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Content editor for website template ${contentEditorTemplate.id}`}
        >
          <div className="h-full w-full">
            <EditorContent1
              key={contentEditorTemplate.id}
              username={username}
              initialContent={{
                html: buildEditorHtml(contentEditorTemplate),
                script: contentEditorTemplate.code_script,
                data: contentEditorTemplate.code_data,
              }}
              onClose={() => setContentEditorTemplate(null)}
            />
          </div>
        </div>
      )}

    </main>
  )
}

/* ================================================= */
/* SINGLE TEMPLATE */
/* ================================================= */

function TemplateCard({
  template,
  isEdited = false,
}: {
  template: WebsiteTemplate
  isEdited?: boolean
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white p-2.5 font-[inherit] shadow-sm dark:border-zinc-800 dark:bg-zinc-900">

      <div className="px-2.5 py-1.5">

        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          {isEdited ? "Edited website template" : "website_template"}
        </div>

        <div className="mt-1 flex items-center justify-between">

          <div className="text-sm font-semibold">
            {isEdited ? "Updated Website Template" : "Website Template"} #{template.id}
          </div>

          <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-500 dark:bg-zinc-800">
            {template.subcategory || "Website"}
          </span>

        </div>

      </div>

      <div className="pt-1.5">
        <TemplatePreview template={template} />

      </div>

    </div>
  )
}

/* ================================================= */
/* TEMPLATE LIST */
/* ================================================= */

function TemplateList({
  templates,
}: {
  templates: WebsiteTemplate[]
}) {
  return (
    <div className="space-y-3">

      {templates.map(
        (template) => (

          <details
            key={template.id}
            className="overflow-hidden rounded-xl border border-zinc-200 bg-white p-2.5 font-[inherit] shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >

            <summary className="cursor-pointer list-none px-2.5 py-1.5">

              <div className="flex items-center justify-between">

                <div>

                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Website Template
                  </div>

                  <div className="mt-1 text-sm font-semibold">
                    Website Template #{template.id}
                  </div>

                </div>

                <span className="text-xs text-zinc-400">
                  View
                </span>

              </div>

            </summary>

            <div className="pt-2.5">
              <TemplatePreview template={template} />

            </div>

          </details>

        ),
      )}

    </div>
  )
}

/* ================================================= */
/* TEMPLATE PREVIEW */
/* ================================================= */

function buildPreviewDocument(
  template: WebsiteTemplate,
): string {
  let html = template.code.trim()
  let data = template.code_data.trim()

  html = html.replace(
    /<script>\s*(?:var|const|let)\s+data\s*=\s*\{[\s\S]*?\}\s*;?\s*<\/script>\s*/i,
    "",
  )

  if (data) {
    data = data.replace(
      /^(?:var|const|let)\s+data\s*=\s*/i,
      "",
    )
    data = data.replace(/;\s*$/, "").trim()

    const dataScript = `<script>window.data = ${data.startsWith("{") ? data : `{${data}}`};</script>`

    html = html.includes("</body>")
      ? html.replace("</body>", `${dataScript}</body>`)
      : `${dataScript}${html}`
  }

  if (template.code_script.trim()) {
    const script = `<script>${template.code_script}</script>`

    html = html.includes('<script src="script.js"></script>')
      ? html.replace(
          '<script src="script.js"></script>',
          script,
        )
      : html.includes("</body>")
        ? html.replace("</body>", `${script}</body>`)
        : `${html}${script}`
  }

  return html
}

function buildEditorHtml(template: WebsiteTemplate): string {
  let html = template.code.trim()
  const script = template.code_script.trim()

  if (!script) return html

  const scriptTag = `<script>${script}</script>`

  return html.includes('<script src="script.js"></script>')
    ? html.replace('<script src="script.js"></script>', scriptTag)
    : html.includes("</body>")
      ? html.replace("</body>", `${scriptTag}</body>`)
      : `${html}${scriptTag}`
}

function TemplatePreview({
  template,
}: {
  template: WebsiteTemplate
}) {
  return (
    <div className="relative mt-3 border border-orange-500">
      <span className="absolute -left-px -top-[13px] z-10 bg-orange-500 px-1.5 py-0.5 text-[9px] font-medium leading-3 text-white">
        UI Preview
      </span>
      <span aria-hidden="true" className="absolute -left-1 -top-1 z-10 size-2 bg-orange-500" />
      <span aria-hidden="true" className="absolute -right-1 -top-1 z-10 size-2 bg-orange-500" />
      <span aria-hidden="true" className="absolute -bottom-1 -left-1 z-10 size-2 bg-orange-500" />
      <span aria-hidden="true" className="absolute -bottom-1 -right-1 z-10 size-2 bg-orange-500" />
      <div className="overflow-hidden bg-zinc-100 dark:bg-zinc-950">
        <div
          className="w-full"
          style={{ zoom: 0.65 }}
        >
          <iframe
            srcDoc={buildPreviewDocument(template)}
            title={`Preview of website template ${template.id}`}
            sandbox="allow-scripts allow-same-origin"
            className="h-full w-full bg-white"
            style={{ aspectRatio: "16/9" }}
          />
        </div>
      </div>
    </div>
  )
}

/* ================================================= */
/* CODE BLOCK */
/* ================================================= */

function CodeBlock({
  title,
  value,
}: {
  title: string
  value: string
}) {
  if (!value) {
    return null
  }

  return (
    <div>

      <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
        {title}
      </div>

      <pre className="max-h-96 overflow-auto rounded-xl bg-zinc-950 p-4 text-xs leading-5 text-zinc-200">
        {value}
      </pre>

    </div>
  )
}