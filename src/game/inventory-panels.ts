/** Run-local presentation state for the inventory's expandable sections. */
export class InventoryPanels {
  stats = true;
  chakras = false;
  private sawChakra = false;

  reset(): void {
    this.stats = true;
    this.chakras = false;
    this.sawChakra = false;
  }

  /** Reveal the tree once, including discoveries carried across runs. */
  observeChakras(hasKnownOrOpenChakra: boolean): void {
    if (hasKnownOrOpenChakra && !this.sawChakra) {
      this.sawChakra = true;
      this.chakras = true;
    }
  }
}
