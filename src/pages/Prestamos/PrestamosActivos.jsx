import { useState, useEffect, useRef } from 'react';
import useGetData from '../../hooks/useGetData';
import { TableCell, TableRow } from "@/components/ui/table";


const PrestamosActivos = () => {
  const [searchTerm, setSearchTerm] = useState(""); // Estado del término de búsqueda
  const [filteredPrestamos, setFilteredPrestamos] = useState([]); // Estado de préstamos filtrados
  const inputRef = useRef(null); // Referencia al input para enfocarlo
  const { data: prestamosData, error: prestamosError, loading: prestamosLoading } = useGetData(['prestamos/todosPrestamos']);

  // Enfocar el input cuando el componente se monta
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  // Actualizar los préstamos filtrados cuando prestamosData o searchTerm cambien
  useEffect(() => {
    if (prestamosData && prestamosData['prestamos/todosPrestamos']) {
      let prestamos = prestamosData['prestamos/todosPrestamos'].filter(prestamo => prestamo.estado === 'actual');
      // Ordenar por fecha_entrega descendente (más reciente primero)
      prestamos = prestamos.sort((a, b) => {
        // Convertir a Date robustamente, soportando ambos formatos
        const parseDate = (str) => {
          // Si ya es Date, retorna
          if (str instanceof Date) return str;
          // Si es string tipo '08/11/2025 6:22:27 PM' o '2025-08-11T18:22:27.000Z'
          // Reemplaza '-' por '/' para forzar formato americano si es necesario
          let s = str.replace(/-/g, '/');
          let d = new Date(s);
          if (isNaN(d)) {
            // Intenta invertir si es DD/MM/YYYY
            const parts = str.match(/(\d{2})\/(\d{2})\/(\d{4})/);
            if (parts) {
              d = new Date(`${parts[3]}/${parts[2]}/${parts[1]}${str.slice(10)}`);
            }
          }
          return d;
        };
        return parseDate(b.fecha_entrega) - parseDate(a.fecha_entrega);
      });

      if (searchTerm === "") {
        setFilteredPrestamos(prestamos); // Si no hay término de búsqueda, mostrar todos
      } else {
        // Filtrar préstamos por el término de búsqueda
        const prestamosFiltrados = prestamos.filter(prestamo => 
          prestamo.Elemento.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
          prestamo.elementos_idelemento.toString().includes(searchTerm) ||
          prestamo.PrestamoCorriente.Cliente.documento.toString().includes(searchTerm) ||
          prestamo.PrestamoCorriente.Cliente.nombre.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredPrestamos(prestamosFiltrados);
      }
    }
  }, [prestamosData, searchTerm]); // Actualizar cuando cambien los datos o el término de búsqueda

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value); // Actualizar el término de búsqueda
  };

  if (prestamosLoading) return <p>Cargando...</p>;
  if (prestamosError) return <p>{prestamosError}</p>;

  return (
    <div style={{ textAlign: 'center' }}><br/>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '25px', fontWeight: 'bold', marginRight: '10px' }}>Elementos Prestados</h1>
        <input
          ref={inputRef}
          type="text"
          placeholder="Filtra por ID o descripción"
          value={searchTerm}
          onChange={handleSearchChange}
          style={{
            width: '250px',
            padding: '7px',
            border: '2px solid black',
            borderRadius: '5px',
          }}
        />
      </div>
      <div className="max-h-[500px] max-w-[1200px] overflow-y-auto overflow-x-auto">
        <table style={{ margin: '0 auto' }}>
          <thead>
            <tr>
              <th>Documento</th>
              <th>Nombre</th>
              <th>Grupo</th>
              <th>Codigo</th>
              <th>Descripcion</th>
              <th>Cantidad</th>
              <th>Fecha</th>
              <th>Observaciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredPrestamos.length > 0 ? (filteredPrestamos.map((prestamo, idx) => {
              // Formatear fecha a DD/MM/YYYY HH:mm:ss
              const formatFecha = (fechaStr) => {
                const d = new Date(fechaStr.replace(/-/g, '/'));
                if (isNaN(d)) return fechaStr;
                const pad = n => n.toString().padStart(2, '0');
                let hours = d.getHours();
                const ampm = hours >= 12 ? 'PM' : 'AM';
                hours = hours % 12;
                hours = hours ? hours : 12; // 0 => 12
                return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ` +
                  `${pad(hours)}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${ampm}`;
              };
              return (
                <tr key={prestamo.PrestamoCorriente.documento + '-' + idx}>
                  <td>{prestamo.PrestamoCorriente.Cliente.documento}</td>
                  <td>{prestamo.PrestamoCorriente.Cliente.nombre}</td>
                  <td>{prestamo.PrestamoCorriente.Cliente.roles_idrol}</td>
                  <td>{prestamo.Elemento.idelemento}</td>
                  <td>{prestamo.Elemento.descripcion}</td>
                  <td>{prestamo.cantidad}</td>
                  <td>{formatFecha(prestamo.fecha_entrega)}</td>
                  <td>{prestamo.observaciones}</td>
                </tr>
              );
            })
          ) : (
            <TableRow>
              <TableCell colSpan="9">No hay préstamos</TableCell>
            </TableRow>
          )}
          </tbody>
        </table>
      </div>    
    </div>
  );
};

export default PrestamosActivos;
