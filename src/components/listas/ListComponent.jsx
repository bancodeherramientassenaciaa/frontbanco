import React, { useState } from 'react';

const ListComponent = ({
    data, // Datos de la lista
    columns, // Definición de las columnas (etiquetas)
    renderRow, // Función para renderizar cada fila
    searchKeys = [], // Llaves para realizar la búsqueda
    title, // Título por defecto
    showSearch = true
}) => {
    const [searchTerm, setSearchTerm] = useState('');

    // Filtrar los datos según el término de búsqueda
    const filteredData = searchKeys.length > 0
    ? data?.filter((item) =>
          searchKeys.some((key) => {
              if (key === 'Elemento.descripcion') {
                  return item.Elemento?.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
              }
              return item[key]?.toString().toLowerCase().includes(searchTerm.toLowerCase());
          })
      )
    : data

    return (
        <div className="p-2">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-black p-4 mb-4">{title}</h1>
                {/* Condicional para mostrar la barra de búsqueda */}
                {showSearch && (
                    <input
                        type="text"
                        className="border-2 border-black p-2 w-1/3 mb-4 rounded-md"
                        placeholder="Buscar..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                )}
            </div>

            {/* Tabla responsiva y clara, ocupa todo el ancho disponible */}
            <div className="w-full flex justify-center">
                <div className="max-h-[600px] w-full overflow-y-auto">
                    <table className="w-full bg-white border border-black text-sm table-fixed">
                        <colgroup>
                            {columns.map((col, idx) => {
                                // Si la columna es Correo, dale más ancho
                                if (typeof col === 'string' && col.toLowerCase().includes('correo')) {
                                    return <col key={idx} style={{ width: '22%' }} />;
                                }
                                // El resto reparte el ancho restante
                                return <col key={idx} style={{ width: `${(78) / (columns.length - 1)}%` }} />;
                            })}
                        </colgroup>
                        <thead>
                            <tr>
                                {columns.map((col, index) => (
                                    <th key={index} className="px-3 py-2 bg-black text-white text-center">
                                        {col}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredData?.length > 0 ? (
                                filteredData.map((row, i) =>
                                    renderRow({
                                        ...row,
                                        // Si existe la propiedad correo, fuerza break-words
                                        correo: row.correo ? <span className="break-words whitespace-normal">{row.correo}</span> : row.correo
                                    }, i)
                                )
                            ) : (
                                <tr>
                                    <td colSpan={columns.length} className="text-center py-4">
                                        No hay registros
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ListComponent;
