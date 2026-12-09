"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import html2canvas from "html2canvas"
import { jsPDF } from "jspdf"
import { Controller, useForm } from "react-hook-form"
import DestinationInput from "./DestinationInput"
import ItineraryResult from "./ItineraryResult"
import { BUDGETS, DESTINATION_TYPES, TRAVEL_STYLES } from "@/features/itinerary/options"
import { apiFetch } from "@/services/api"

export type ViewItinerary = {
  destination: string
  days: number
  destinationType: string
  travelStyle: string
  budget: string
  startingLocation: string
  content: string
}

type ItineraryFormValues = {
  destination: string
  numberOfDays: string
  destinationType: string
  travelStyle: string
  budget: string
  startingLocation: string
}

const selectClass = "form-select"

type EditableDay = {
  [key: string]: unknown
  day?: number
  title?: string
  morning?: unknown[]
  afternoon?: unknown[]
  evening?: unknown[]
  places?: unknown[]
  foodSuggestions?: unknown[]
  travelTips?: unknown[]
}

type EditableContent = {
  [key: string]: unknown
  days: EditableDay[]
}

function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function isEditableDay(value: unknown): value is EditableDay {
  return Boolean(value && typeof value === "object" && !Array.isArray(value))
}

function parseEditableContent(content?: string): EditableContent | null {
  if (!content) return null
  try {
    const trimmed = content.trim()
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/i)
    const candidate = fenced ? fenced[1].trim() : trimmed
    const start = candidate.indexOf("{")
    const end = candidate.lastIndexOf("}")
    if (start === -1 || end <= start) return null
    const parsed: unknown = JSON.parse(candidate.slice(start, end + 1))
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null
    const data = parsed as Record<string, unknown>
    return Array.isArray(data.days) && data.days.every(isEditableDay)
      ? { ...data, days: data.days }
      : null
  } catch {
    return null
  }
}

function activityToText(items: unknown[] = []) {
  return items.map((item) => {
    if (typeof item === "string") return item
    if (!item || typeof item !== "object") return String(item ?? "")
    const activity = item as Record<string, unknown>
    const name = String(activity.activity ?? activity.name ?? activity.title ?? activity.place ?? "")
    const duration = String(activity.duration ?? activity.time ?? "")
    const description = String(activity.description ?? activity.details ?? activity.note ?? "")
    return [name, duration, description].filter((value) => value.trim()).join(" | ")
  }).filter(Boolean).join("\n")
}

function stringListToText(items: unknown[] = []) {
  return items.map((item) => typeof item === "string" ? item : activityToText([item])).filter(Boolean).join("\n")
}

function placeList(items: unknown[] = []) {
  return items.map((item) => typeof item === "string" ? item : activityToText([item]))
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]!)
}

function toEditorHtml(text: string) {
  if (/^\s*<(?:p|h[1-6]|ul|ol|blockquote)\b/i.test(text)) return text
  return text.split(/\r?\n/).map((line) => `<p>${escapeHtml(line)}</p>`).join("")
}

function editorValue(items: unknown[], text: string) {
  if (
    items.length === 1 &&
    typeof items[0] === "string" &&
    /^\s*<(?:p|h[1-6]|ul|ol|blockquote)\b/i.test(items[0])
  ) {
    return items[0]
  }
  return toEditorHtml(text)
}

function ToolbarButton({
  label,
  active,
  onClick,
}: {
  label: string
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`btn btn-sm ${active ? "btn-primary" : "btn-outline-secondary"}`}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {label}
    </button>
  )
}

function RichTextEditor({
  id,
  label,
  value,
  onChange,
  minHeight,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  minHeight: number
}) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: value || "<p></p>",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id,
        "aria-label": label,
        class: "tiptap-content",
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getText() ? currentEditor.getHTML() : "")
    },
  })

  useEffect(() => {
    if (editor && editor.getHTML() !== (value || "<p></p>")) {
      editor.commands.setContent(value || "<p></p>", { emitUpdate: false })
    }
  }, [editor, value])

  if (!editor) return null

  return (
    <div className="tiptap-editor">
      <div className="tiptap-toolbar" role="toolbar" aria-label={`${label} formatting`}>
        <ToolbarButton
          label="Bold"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          label="Italic"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          label="Heading"
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        />
        <ToolbarButton
          label="Bulleted list"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          label="Numbered list"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
      </div>
      <EditorContent editor={editor} style={{ "--tiptap-min-height": `${minHeight}px` } as CSSProperties} />
    </div>
  )
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
    </svg>
  )
}

function SaveIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 3h12l2 2v16H5z" />
      <path d="M8 3v6h8V3M8 21v-7h8v7" />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  )
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  options: readonly { value: string; label: string }[]
  placeholder: string
  disabled: boolean
}) {
  const known = options.some((option) => option.value === value)

  return (
    <div>
      <label htmlFor={id} className="form-label">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={selectClass}
      >
        <option value="">{placeholder}</option>
        {!known && value ? <option value={value}>{value}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function ItineraryForm({
  view = null,
  itinerary = null,
  itineraryId = null,
}: {
  view?: ViewItinerary | null
  itinerary?: ViewItinerary | null
  itineraryId?: number | null
}) {
  const initial = view ?? itinerary
  const isView = Boolean(view)
  const isEdit = Boolean(itinerary)
  const {
    control,
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<ItineraryFormValues>({
    defaultValues: {
      destination: initial?.destination ?? "",
      numberOfDays: initial ? String(initial.days) : "",
      destinationType: initial?.destinationType ?? "",
      travelStyle: initial?.travelStyle ?? "",
      budget: initial?.budget ?? "",
      startingLocation: initial?.startingLocation ?? "",
    },
  })
  const destination = watch("destination")
  const numberOfDays = watch("numberOfDays")
  const destinationType = watch("destinationType")
  const travelStyle = watch("travelStyle")
  const budget = watch("budget")
  const startingLocation = watch("startingLocation")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(initial?.content ?? null)
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)
  const editableContent = useState(() => parseEditableContent(initial?.content))[0]
  const [editableDays, setEditableDays] = useState<EditableDay[]>(() => editableContent?.days ?? [])
  const [rawContentFallback, setRawContentFallback] = useState(initial?.content ?? "")

  const exportContentRef = useRef<HTMLDivElement>(null)

  const exportPdf = async () => {
    const exportContent = exportContentRef.current
    if (!exportContent) {
      setError("Unable to export the itinerary.")
      return
    }

    const pdf = new jsPDF({ unit: "mm", format: "a4" })
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const margin = 8
    const contentWidth = pageWidth - margin * 2
    const contentHeight = pageHeight - margin * 2
    const fileName = (destination || "itinerary").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "itinerary"
    setError(null)
    const exportClone = exportContent.cloneNode(true) as HTMLDivElement
    exportClone.classList.add("itinerary-pdf-export")
    exportClone.setAttribute("aria-hidden", "true")
    Object.assign(exportClone.style, {
      position: "absolute",
      left: "0",
      top: "0",
      width: "1050px",
      margin: "0",
      zIndex: "-1",
      pointerEvents: "none",
      background: "#fff",
      height: "auto",
      minHeight: "0",
      marginBottom: "0",
      paddingBottom: "0",
    })
    exportClone.querySelectorAll<HTMLElement>(".itin-day-nav").forEach((nav) => {
      nav.style.position = "static"
    })
    document.body.appendChild(exportClone)

    try {
      await document.fonts.ready
      const canvas = await html2canvas(exportClone, {
        backgroundColor: "#fff",
        scale: 1.5,
        useCORS: true,
        windowWidth: 1050,
        width: 1050,
        scrollX: 0,
        scrollY: 0,
      })
      const rootTop = exportClone.getBoundingClientRect().top
      const pixelsPerCssPixel = canvas.width / exportClone.offsetWidth
      const lastContent = exportClone.querySelector<HTMLElement>(
        ".itin, .markdown-container, .itin-empty",
      )
      const layoutBottom = lastContent
        ? Math.min(canvas.height, Math.ceil((lastContent.getBoundingClientRect().bottom - rootTop) * pixelsPerCssPixel))
        : canvas.height
      const sampledCanvas = document.createElement("canvas")
      sampledCanvas.width = 256
      sampledCanvas.height = Math.max(1, Math.ceil(canvas.height * sampledCanvas.width / canvas.width))
      const sampledContext = sampledCanvas.getContext("2d", { willReadFrequently: true })
      if (!sampledContext) throw new Error("Unable to inspect the itinerary PDF pages.")
      sampledContext.drawImage(canvas, 0, 0, sampledCanvas.width, sampledCanvas.height)
      const sampledPixels = sampledContext.getImageData(0, 0, sampledCanvas.width, sampledCanvas.height).data
      let lastVisibleRow = -1
      for (let y = sampledCanvas.height - 1; y >= 0 && lastVisibleRow === -1; y -= 1) {
        const rowStart = y * sampledCanvas.width * 4
        for (let x = 0; x < sampledCanvas.width; x += 1) {
          const pixel = rowStart + x * 4
          if (sampledPixels[pixel] < 248 || sampledPixels[pixel + 1] < 248 || sampledPixels[pixel + 2] < 248) {
            lastVisibleRow = y
            break
          }
        }
      }
      const visibleContentBottom = lastVisibleRow === -1
        ? 0
        : Math.ceil((lastVisibleRow + 2) * canvas.height / sampledCanvas.height)
      const contentBottom = Math.min(layoutBottom, visibleContentBottom || layoutBottom)
      const pagePixelHeight = canvas.width * contentHeight / contentWidth
      const sectionEnds = Array.from(
        exportClone.querySelectorAll<HTMLElement>(".itin-hero, .itin-day-nav, .itin-day, .itin-panels"),
      )
        .map((section) => (section.getBoundingClientRect().bottom - rootTop) * pixelsPerCssPixel)
        .filter((end) => end > 0 && end < contentBottom)
        .sort((a, b) => a - b)

      let sourceY = 0
      let pageIndex = 0
      while (sourceY < contentBottom) {
        const maxPageEnd = Math.min(sourceY + pagePixelHeight, contentBottom)
        const safePageEnd = sectionEnds
          .filter((end) => end > sourceY && end <= maxPageEnd)
          .at(-1)
        const minUsefulPageEnd = maxPageEnd - pagePixelHeight * 0.02
        const pageEnd = safePageEnd && safePageEnd >= minUsefulPageEnd ? safePageEnd : maxPageEnd
        const sliceHeight = Math.ceil(pageEnd - sourceY)
        const pageCanvas = document.createElement("canvas")
        pageCanvas.width = canvas.width
        pageCanvas.height = sliceHeight
        const context = pageCanvas.getContext("2d")
        if (!context) throw new Error("Unable to prepare the itinerary PDF page.")
        context.drawImage(canvas, 0, sourceY, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight)

        if (pageIndex > 0) pdf.addPage()
        const imageHeight = sliceHeight * contentWidth / canvas.width
        pdf.addImage(pageCanvas, "PNG", margin, margin, contentWidth, imageHeight)
        sourceY = pageEnd
        pageIndex += 1
      }

      pdf.save(`${fileName}.pdf`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to export the itinerary.")
    } finally {
      exportClone.remove()
    }
  }

  const updateEditableDay = (index: number, field: string, value: unknown) => {
    setEditableDays((days) => days.map((day, dayIndex) => dayIndex === index ? { ...day, [field]: value } : day))
  }

  const addDay = () => {
    const nextDay = editableDays.length + 1
    setEditableDays((days) => [...days, { day: nextDay, title: "", morning: [], afternoon: [], evening: [] }])
    setValue("numberOfDays", String(nextDay), { shouldDirty: true })
  }

  const removeDay = (index: number) => {
    setEditableDays((days) => {
      const remaining = days.filter((_, dayIndex) => dayIndex !== index).map((day, dayIndex) => ({ ...day, day: dayIndex + 1 }))
      setValue("numberOfDays", String(remaining.length), { shouldDirty: true })
      return remaining
    })
  }

  const onSubmit = async (values: ItineraryFormValues) => {
    if (isView) return
    setError(null)
    setSavedMessage(null)
    setLoading(true)

    try {
      if (isEdit && itineraryId) {
        const content = editableContent
          ? JSON.stringify({ ...editableContent, destination: values.destination, days: editableDays }, null, 2)
          : rawContentFallback
        await apiFetch(`/itineraries/${itineraryId}`, {
          method: "PUT",
          body: JSON.stringify({
            destination: values.destination,
            numberOfDays: Number(values.numberOfDays),
            destinationType: values.destinationType,
            travelStyle: values.travelStyle,
            budget: values.budget,
            startingLocation: values.startingLocation,
            content,
          }),
        })
        setResult(content)
        setSavedMessage("Itinerary updated.")
        return
      }

      setResult(null)
      const data = await apiFetch("/itineraries/generate", {
        method: "POST",
        body: JSON.stringify({
          destination: values.destination,
          numberOfDays: Number(values.numberOfDays),
          destinationType: values.destinationType,
          travelStyle: values.travelStyle,
          budget: values.budget,
          startingLocation: values.startingLocation,
        }),
      })

      setResult(data.text ?? JSON.stringify(data.raw ?? data))
      if (data.itinerary?.id) {
        setSavedMessage("Itinerary saved.")
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container-fluid p-0">
      <div className="row g-3">
        <div className="col-12">
          <div className="card h-100 border-0 mb-3">
            <div className="card-body d-flex flex-column p-3">
              <div className="d-flex align-items-center justify-content-between gap-2">
                <h2 className="card-title mb-0">{isView ? "Saved Trip" : isEdit ? "Edit Trip Details" : "Plan Your Trip"}</h2>
                {(isView || isEdit) ? (
                  <div>
                    <button className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2" type="button" onClick={exportPdf}>
                      <DownloadIcon />
                      <span>Export</span>
                    </button>
                  </div>
                ) : null}
              </div>

              <form id="itinerary-edit-form" onSubmit={handleSubmit(onSubmit)} className="mt-3">
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label htmlFor="destination" className="form-label">Destination</label>
                    <Controller
                      name="destination"
                      control={control}
                      rules={{ required: "Destination is required" }}
                      render={({ field }) => (
                        <DestinationInput
                          id="destination"
                          value={field.value}
                          onChange={field.onChange}
                          onSelect={(suggestion) => field.onChange(suggestion.display_name)}
                          placeholder="Enter destination (e.g., Paris, France)"
                          disabled={isView || isEdit}
                          required={false}
                        />
                      )}
                    />
                    {errors.destination ? <div className="text-danger small mt-1">{errors.destination.message}</div> : null}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="startingLocation" className="form-label">Starting Location</label>
                    <Controller
                      name="startingLocation"
                      control={control}
                      rules={{ required: "Starting location is required" }}
                      render={({ field }) => (
                        <DestinationInput
                          id="startingLocation"
                          value={field.value}
                          onChange={field.onChange}
                          onSelect={(suggestion) => field.onChange(suggestion.display_name)}
                          placeholder="City you are departing from"
                          disabled={isView || isEdit}
                          required={false}
                        />
                      )}
                    />
                    {errors.startingLocation ? <div className="text-danger small mt-1">{errors.startingLocation.message}</div> : null}
                  </div>

                  <div className="col-6 col-md-3">
                    <label htmlFor="numberOfDays" className="form-label">Number of Days</label>
                    <input
                      type="number"
                      id="numberOfDays"
                      placeholder="#"
                      disabled={isView || isEdit}
                      className="form-control"
                      {...register("numberOfDays", {
                        required: "Number of days is required",
                        min: { value: 1, message: "Minimum is 1 day" },
                        max: { value: 30, message: "Maximum is 30 days" },
                      })}
                    />
                    {errors.numberOfDays ? <div className="text-danger small mt-1">{errors.numberOfDays.message}</div> : null}
                  </div>

                  <div className="col-6 col-md-3">
                    <Controller
                      name="destinationType"
                      control={control}
                      rules={{ required: "Destination type is required" }}
                      render={({ field }) => (
                        <SelectField
                          id="destinationType"
                          label="Destination Type"
                          value={field.value}
                          onChange={field.onChange}
                          options={DESTINATION_TYPES}
                          placeholder="Select type"
                          disabled={isView || isEdit}
                        />
                      )}
                    />
                    {errors.destinationType ? <div className="text-danger small mt-1">{errors.destinationType.message}</div> : null}
                  </div>

                  <div className="col-6 col-md-3">
                    <Controller
                      name="travelStyle"
                      control={control}
                      rules={{ required: "Travel style is required" }}
                      render={({ field }) => (
                        <SelectField
                          id="travelStyle"
                          label="Travel Style"
                          value={field.value}
                          onChange={field.onChange}
                          options={TRAVEL_STYLES}
                          placeholder="Select style"
                          disabled={isView || isEdit}
                        />
                      )}
                    />
                    {errors.travelStyle ? <div className="text-danger small mt-1">{errors.travelStyle.message}</div> : null}
                  </div>

                  <div className="col-6 col-md-3">
                    <Controller
                      name="budget"
                      control={control}
                      rules={{ required: "Budget is required" }}
                      render={({ field }) => (
                        <SelectField
                          id="budget"
                          label="Budget"
                          value={field.value}
                          onChange={field.onChange}
                          options={BUDGETS}
                          placeholder="Select budget"
                          disabled={isView || isEdit}
                        />
                      )}
                    />
                    {errors.budget ? <div className="text-danger small mt-1">{errors.budget.message}</div> : null}
                  </div>

                  {!isView && !isEdit ? (
                    <div className="col-12 d-flex justify-content-end">
                      <button type="submit" className="btn btn-primary" disabled={loading}>Generate</button>
                    </div>
                  ) : null}
                </div>
              </form>

              {isEdit && editableContent ? (
                <section className="mt-4">
                  <div className="d-flex align-items-center justify-content-between mb-3">
                    <h3 className="h5 mb-0">Day Details</h3>
                    <button type="button" className="btn btn-outline-primary btn-sm d-inline-flex align-items-center justify-content-center" onClick={addDay} aria-label="Add day" title="Add Day"><PlusIcon /></button>
                  </div>
                  <div className="d-grid gap-3">
                    {editableDays.map((day, index) => (
                      <div className="border rounded p-3" key={`edit-day-${index}`}>
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                          <label className="fw-semibold" htmlFor={`day-title-${index}`}>Day {index + 1}</label>
                          <button type="button" className="btn btn-outline-danger btn-sm d-inline-flex align-items-center justify-content-center" onClick={() => removeDay(index)} aria-label={`Remove day ${index + 1}`} title={`Remove Day ${index + 1}`}>
                            <TrashIcon />
                          </button>
                        </div>
                        <div className="mb-3">
                          <label className="form-label" htmlFor={`day-title-${index}`}>Title</label>
                          <input
                            id={`day-title-${index}`}
                            className="form-control"
                            value={day.title ?? ""}
                            onChange={(e) => updateEditableDay(index, "title", e.target.value)}
                          />
                        </div>
                        {(["morning", "afternoon", "evening"] as const).map((period) => (
                          <div className="mb-3" key={period}>
                            <label className="form-label text-capitalize" htmlFor={`day-${period}-${index}`}>
                              {period}
                            </label>
                            <RichTextEditor
                              id={`day-${period}-${index}`}
                              label={`${period} activities`}
                              minHeight={96}
                              value={editorValue(asList(day[period]), activityToText(day[period] ?? []))}
                              onChange={(value) => updateEditableDay(index, period, value ? [value] : [])}
                            />
                          </div>
                        ))}
                        {(["places", "foodSuggestions", "travelTips"] as const).map((field) => (
                          <div className="mb-3" key={field}>
                            <label className="form-label" htmlFor={`day-${field}-${index}`}>
                              {field === "foodSuggestions" ? "Food" : field === "travelTips" ? "Travel Tips" : "Places"}
                            </label>
                            {field === "places" ? (
                              <div className="d-flex flex-wrap gap-2 align-items-start">
                                {placeList(day[field] ?? []).map((place, placeIndex) => (
                                  <div
                                    className="d-flex gap-2 align-items-start"
                                    key={`day-place-${index}-${placeIndex}`}
                                    style={{ flex: "1 1 240px", minWidth: 0 }}
                                  >
                                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                                      <DestinationInput
                                        id={`day-place-${index}-${placeIndex}`}
                                        value={place}
                                        placeholder="Search and select a place"
                                        onChange={(value) => {
                                          const places = placeList(day[field] ?? [])
                                          places[placeIndex] = value
                                          updateEditableDay(index, field, places.filter(Boolean))
                                        }}
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      className="btn btn-outline-danger btn-sm d-inline-flex align-items-center justify-content-center"
                                      aria-label={`Remove place ${placeIndex + 1}`}
                                      title="Remove Place"
                                      onClick={() => {
                                        const places = placeList(day[field] ?? [])
                                        places.splice(placeIndex, 1)
                                        updateEditableDay(index, field, places)
                                      }}
                                    >
                                      <TrashIcon />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  className="btn btn-outline-primary btn-sm d-inline-flex align-items-center justify-content-center"
                                  aria-label="Add place"
                                  title="Add Place"
                                  onClick={() => updateEditableDay(index, field, [...placeList(day[field] ?? []), ""])}
                                >
                                  <PlusIcon />
                                </button>
                              </div>
                            ) : (
                              <RichTextEditor
                                id={`day-${field}-${index}`}
                                label={field === "foodSuggestions" ? "Food" : "Travel tips"}
                                minHeight={72}
                                value={editorValue(asList(day[field]), stringListToText(day[field] ?? []))}
                                onChange={(value) => updateEditableDay(index, field, value ? [value] : [])}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
              {isEdit && !editableContent ? (
                <div className="mt-4">
                  <label htmlFor="itinerary-content" className="form-label">Itinerary Content</label>
                  <textarea
                    id="itinerary-content"
                    className="form-control font-monospace"
                    rows={16}
                    value={rawContentFallback}
                    onChange={(e) => setRawContentFallback(e.target.value)}
                  />
                </div>
              ) : null}
              {isEdit ? (
                <div className="d-flex justify-content-end mt-4">
                  <button type="submit" form="itinerary-edit-form" className="btn btn-primary d-inline-flex align-items-center justify-content-center" disabled={loading} aria-label="Update itinerary" title="Update">
                    <SaveIcon />
                  </button>
                </div>
              ) : null}

              {error && (
                <div className="alert alert-danger mt-3">Error: {error}</div>
              )}

              {savedMessage && (
                <div className="alert alert-success mt-3 mb-0">{savedMessage}</div>
              )}

              <div className="mt-auto" />
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="card border-0 mb-3">
            <div className="card-body p-2 p-md-3" ref={exportContentRef}>
              <ItineraryResult
                result={result}
                loading={loading}
                destination={destination}
                days={numberOfDays}
                destinationType={destinationType}
                travelStyle={travelStyle}
                budget={budget}
                startingLocation={startingLocation}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
