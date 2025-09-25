import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import useGetData from "@/hooks/useGetData";
import InputPrestamo from '../Prestamos/InputPrestamo.jsx';

export const HomePage = () => {

  const { data: dataPrestamos, error: errorPrestamos, loading: loadingPrestamos } = useGetData(["prestamos/todosPrestamos"]);
  const { data: dataPrestamosEs, error: errorPrestamosEs, loading: loadingPrestamosEs } = useGetData(["prestamosEs/todosEspeciales"]);
  const { data: dataMoras, error: errorMoras, loading: loadingMoras } = useGetData(["moras"]);
  const { data: dataDanos, error: errorDanos, loading: loadingDanos } = useGetData(["danos"]);
  const { data: dataEncargos, error: errorEncargos, loading: loadingEncargos } = useGetData(["encargos/admin"]);
  const { data: dataHistorial, error, loading } = useGetData(["historial"]);

  const cantidadPrestamos = dataPrestamos["prestamos/todosPrestamos"] || [];
  const cantidadPrestamosEs = dataPrestamosEs["prestamosEs/todosEspeciales"] || [];
  const cantidadMoras = dataMoras["moras"] || [];
  const cantidadDanos = dataDanos["danos"] || [];
  const cantidadEncargos = dataEncargos["encargos/admin"] || [];
  const prestamos = dataHistorial["historial"] || [];

  // Función para obtener el préstamo con la fecha más actual
  const getLatestPrestamos = () => {
    if (!prestamos || prestamos.length === 0) return [];
    const maxDate = prestamos.reduce((max, prestamo) => {
      const fecha = new Date(prestamo.fecha_accion || 0);
      return fecha.getTime() > max.getTime() ? fecha : max;
    }, new Date(0));
    return prestamos.filter(prestamo => {
      const fecha = new Date(prestamo.fecha_accion || 0);
      return fecha.getTime() === maxDate.getTime();
    });
  };

  const countPrestamosByState = (state) => cantidadPrestamos.filter(prestamo => prestamo.estado === state).length;
  const countPrestamosEsByState = (state) => cantidadPrestamosEs.filter(prestamo => prestamo.estado === state).length;
  const totalMoras = cantidadMoras.length;
  const totalDanos = cantidadDanos.length;
  const totalEncargos = cantidadEncargos.length;
  const latestPrestamos = getLatestPrestamos();


  // Función para descargar el Excel
  const handleExportExcel = async () => {
    try {
      // Crear elemento para mostrar estado de carga
      const loadingIndicator = document.createElement('div');
      loadingIndicator.style.position = 'fixed';
      loadingIndicator.style.top = '20px';
      loadingIndicator.style.right = '20px';
      loadingIndicator.style.padding = '12px 20px';
      loadingIndicator.style.backgroundColor = '#3B82F6';
      loadingIndicator.style.color = 'white';
      loadingIndicator.style.borderRadius = '4px';
      loadingIndicator.style.zIndex = '9999';
      loadingIndicator.textContent = 'Generando Excel...';
      document.body.appendChild(loadingIndicator);

      // Obtener token del almacenamiento local
      const token = localStorage.getItem('token') || localStorage.getItem('authToken');
      
      // Usar la URL correcta desde las variables de entorno
      console.log('Iniciando descarga de Excel desde:', `${import.meta.env.VITE_API_URL}/excel/exportar-todo`);
      
      // Usar la API de descarga del navegador
      const downloadWindow = window.open(`${import.meta.env.VITE_API_URL}/excel/exportar-todo?token=${token}`, '_blank');
      
      // Eliminar indicador de carga después de un tiempo
      setTimeout(() => {
        document.body.removeChild(loadingIndicator);
        
        // Mostrar mensaje de éxito
        const successMsg = document.createElement('div');
        successMsg.style.position = 'fixed';
        successMsg.style.top = '20px';
        successMsg.style.right = '20px';
        successMsg.style.padding = '12px 20px';
        successMsg.style.backgroundColor = '#10B981';
        successMsg.style.color = 'white';
        successMsg.style.borderRadius = '4px';
        successMsg.style.zIndex = '9999';
        successMsg.textContent = 'Excel generado correctamente';
        document.body.appendChild(successMsg);
        setTimeout(() => document.body.removeChild(successMsg), 3000);
      }, 2000);

      // En este enfoque alternativo, abrimos directamente una ventana nueva con la URL
      // lo que permite que el navegador maneje la descarga directamente sin procesar el blob
    } catch (err) {
      console.error('Error en la exportación:', err);
      
      // Eliminar indicador de carga si existe
      try {
        const loadingIndicator = document.querySelector('div[style*="Generando Excel"]');
        if (loadingIndicator && loadingIndicator.parentNode) {
          loadingIndicator.parentNode.removeChild(loadingIndicator);
        }
      } catch (e) {
        console.error('Error al eliminar indicador de carga:', e);
      }
      
      // Mostrar mensaje de error
      const errorMsg = document.createElement('div');
      errorMsg.style.position = 'fixed';
      errorMsg.style.top = '20px';
      errorMsg.style.right = '20px';
      errorMsg.style.padding = '12px 20px';
      errorMsg.style.backgroundColor = '#EF4444';
      errorMsg.style.color = 'white';
      errorMsg.style.borderRadius = '4px';
      errorMsg.style.zIndex = '9999';
      errorMsg.textContent = `Error: ${err.message || 'No se pudo exportar el archivo'}`;
      document.body.appendChild(errorMsg);
      setTimeout(() => document.body.removeChild(errorMsg), 5000);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen text-xl">Cargando datos...</div>;
  }
  if (error) {
    return <div className="flex justify-center items-center h-screen text-xl text-red-600">Error al cargar datos</div>;
  }
  return (
    <>
      <div className="flex justify-end mt-4">
        <button
          onClick={handleExportExcel}
          className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded shadow"
        >
          Exportar todo a Excel
        </button>
      </div>
      <section className="grid grid-cols-1 gap-4 mt-6 md:grid-cols-2 lg:grid-cols-5">
        {["Préstamos", "Encargos", "Moras", "Daños", "Préstamos Especiales"].map((item, index) => (
          <Card key={index} className="bg-primary text-primary-foreground">
            <CardHeader className="flex justify-between">
              <CardTitle>
                {item === "Préstamos"
                  ? countPrestamosByState("actual")
                  : item === "Préstamos Especiales"
                  ? countPrestamosEsByState("actual")
                  : item === "Moras"
                  ? totalMoras
                  : item === "Daños"
                  ? totalDanos
                  : item === "Encargos"
                  ? totalEncargos
                  : 0}
              </CardTitle>
              {/* Puedes agregar un ícono aquí si tienes un componente Icon */}
            </CardHeader>
            <CardContent>
              <CardDescription style={{ color: 'white' }}>{item}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </section>
      <section className="mt-6">
        <InputPrestamo />
        <Card className="border-input">
          <div className="max-h-[200px] max-w-[2500px] overflow-y-auto overflow-x-auto">
            <Table>
              <TableHeader sx={{ color: 'white', textAlign: 'center' }}>
                <TableRow>
                  <TableHead className="text-white text-center">Documento</TableHead>
                  <TableHead className="text-white text-center">Usuario</TableHead>
                  <TableHead className="text-white text-center">Elemento</TableHead>
                  <TableHead className="text-white text-center">Cantidad</TableHead>
                  <TableHead className="text-white text-center">Acción</TableHead>
                  <TableHead className="text-white text-center">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {latestPrestamos.length > 0 ? (
                  latestPrestamos.map((prestamo) => (
                    <TableRow key={prestamo.id_historial}>
                      <TableCell>{prestamo.cliente_id}</TableCell>
                      <TableCell>{prestamo.cliente_nombre}</TableCell>
                      <TableCell>{prestamo.elemento_descripcion}</TableCell>
                      <TableCell>{prestamo.cantidad}</TableCell>
                      <TableCell>{prestamo.accion}</TableCell>
                      <TableCell>{prestamo.estado}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan="6">No hay préstamos</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </section>
    </>
  );
}

export default HomePage;
