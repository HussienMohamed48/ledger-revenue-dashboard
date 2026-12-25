interface DataTableProps {
  caption: string
  head: string[]
  rows: (string | number)[][]
}

/** The chart's numbers as a real table, for screen readers and for checking a value. */
export function DataTable({ caption, head, rows }: DataTableProps) {
  return (
    <details className="data-table">
      <summary>Data table</summary>
      <div className="data-table__scroll">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {head.map((cell) => (
                <th key={cell} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={String(row[0])}>
                {row.map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
