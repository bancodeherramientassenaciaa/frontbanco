import React from "react";

export function ExportarExcelButton() {
  const handleExport = async () => {
    try {
      console.log('Iniciando descarga directa...');
      // Usar la misma IP de red que el frontend
      window.open("http://26.95.85.140:3001/api/importar-excel/exportar-sin-auth", "_blank");
      console.log('Descarga iniciada');
    } catch (err) {
      console.error('Error completo:', err);
      alert("No se pudo exportar el Excel: " + err.message);
    }
  };

  return (
    <button
      className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded mb-4"
      onClick={handleExport}
    >
      Exportar toda la información a Excel
    </button>
  );
}
