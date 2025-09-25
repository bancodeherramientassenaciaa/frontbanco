
import React, { useState } from 'react';
import useGetData from '@/hooks/useGetData';
import ListComponent from '@/components/listas/ListComponent';

const IMAGENES_URL = import.meta.env.VITE_IMAGENES_URL;

const HistorialPrestamosEs = () => {
    const { data } = useGetData(['historial/prestamoEs']); 

    // Agregamos la columna Archivo
    const columns = ['Código Pres', 'Documento', 'Nombre', 'Elemento', 'Descripcion', 'Cantidad', 'Observaciones', 'Estado', 'Acción', 'Fecha', 'Admin', 'Archivo'];

    const renderRow = (historial) => (
        <tr key={historial.id_historial} className="border-b">
            <td className="px-4 py-2">{historial.entidad_id}</td>
            <td className="px-4 py-2">{historial.cliente_id}</td>
            <td className="px-4 py-2">{historial.cliente_nombre}</td>
            <td className="px-4 py-2">{historial.elemento_id}</td>
            <td className="px-4 py-2">{historial.elemento_descripcion}</td>
            <td className="px-4 py-2">{historial.cantidad}</td>
            <td className="px-4 py-2">{historial.observaciones}</td>
            <td className="px-4 py-2">{historial.estado}</td>
            <td className="px-4 py-2">{historial.accion}</td>
            <td className="px-4 py-2">{historial.fecha_accion}</td>
            <td className="px-4 py-2">{historial.admin_id}</td>
            <td className="px-4 py-2">
                {historial.archivo
                    ? <a href={`${IMAGENES_URL}/${historial.archivo}`} target="_blank" rel="noopener noreferrer">Ver archivo</a>
                    : 'Sin archivo'}
            </td> 
        </tr>
    );

    return (
        <div>
            <ListComponent
                data={data['historial/prestamoEs']}
                columns={columns}
                renderRow={renderRow}
                searchKeys={['entidad_id', 'cliente_id', 'cliente_nombre', 'elemento_id', 'elemento_descripcion', 'cantidad', 'observaciones', 'estado', 'accion', 'admin_id', 'fecha_accion', 'archivo']}
                title="Historial de Préstamos Especiales"
            />
        </div>
    );
};

export default HistorialPrestamosEs;
