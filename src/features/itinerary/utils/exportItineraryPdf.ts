import html2canvas from "html2canvas"
import { jsPDF } from "jspdf"

export async function exportItineraryPdf(exportContent: HTMLDivElement, destination: string) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 8
  const contentWidth = pageWidth - margin * 2
  const contentHeight = pageHeight - margin * 2
  const fileName = (destination || "itinerary").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "itinerary"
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
  } finally {
    exportClone.remove()
  }
}
