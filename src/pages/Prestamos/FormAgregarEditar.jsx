import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import Swal from 'sweetalert2';
import useSearchElements from "../../hooks/useSearchElements";
import axiosInstance from "../../helpers/axiosConfig.js";
import '../../assets/formAgregarEditarStyles.css'; 

const FormAgregarEditarPrestamo = () => {
    const navigate = useNavigate();
    const { idprestamo } = useParams();
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedItems, setSelectedItems] = useState([]);
    const [documento, setDocumento] = useState('');
    const [nombre, setNombre] = useState('');
    const [grupo, setGrupo] = useState('');
    const [currentResultIndex, setCurrentResultIndex] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [esDuplicacion, setEsDuplicacion] = useState(false);
    const searchInputRef = useRef(null);

    useEffect(() => {
        function focusInput(retries = 5) {
            if (searchInputRef.current) {
                searchInputRef.current.focus();
            } else if (retries > 0) {
                setTimeout(() => focusInput(retries - 1), 100);
            }
        }
        focusInput();
    }, []);

    const { data: searchResults = [], error: searchError, loading: searchLoading } = useSearchElements(searchTerm);

    // Duplicar último préstamo
    const handleDuplicar = async () => {
        try {
            // Obtener el último préstamo global
            const response = await axiosInstance.get(`${import.meta.env.VITE_API_URL}/prestamos/ultimo?nocache=${Date.now()}`);
            const { elementos } = response.data;
            if (!elementos || elementos.length === 0) {
                Swal.fire({
                    title: 'Sin datos',
                    text: 'No hay préstamo anterior para duplicar.',
                    icon: 'info',
                    confirmButtonColor: '#007BFF',
                });
                return;
            }
            // Cargar los elementos en el formulario para edición
            const elementosMapeados = elementos.map((el) => ({
                idelemento: el.elementos_idelemento,
                descripcion: el.descripcion || '',
                cantidad: el.cantidad,
                cantidadd: 0,
                observaciones: el.observaciones || '',
                estado: 'actual',
                tipo: el.tipo || '',
                dispoTotal: Math.max(0, (el.disponibles ?? 0) - (el.minimo ?? 0)),
                cedido: 0,
                cantidadCedida: 0
            }));
            
            // Combinar elementos duplicados con elementos existentes
            const elementosActuales = [...selectedItems];
            const elementosFinales = [];
            
            // Agregar elementos actuales que no están duplicados
            elementosActuales.forEach(actual => {
                const duplicado = elementosMapeados.find(dup => dup.idelemento === actual.idelemento);
                if (duplicado) {
                    // Si el elemento ya existe, sumar las cantidades
                    elementosFinales.push({
                        ...actual,
                        cantidad: actual.cantidad + duplicado.cantidad
                    });
                } else {
                    // Si no está duplicado, mantener el original
                    elementosFinales.push(actual);
                }
            });
            
            // Agregar elementos duplicados que no existen actualmente
            elementosMapeados.forEach(duplicado => {
                const existe = elementosActuales.find(actual => actual.idelemento === duplicado.idelemento);
                if (!existe) {
                    elementosFinales.push(duplicado);
                }
            });
            
            setSelectedItems(elementosFinales);
            setEsDuplicacion(true); // Marcar que se acaba de duplicar
            Swal.fire({
                title: 'Elementos cargados',
                text: 'Se han cargado los elementos del último préstamo. Puedes editarlos y guardar el nuevo préstamo.',
                icon: 'success',
                confirmButtonColor: '#007BFF',
            });
        } catch (error) {
            console.error('Error al duplicar:', error);
            Swal.fire({
                title: 'Error',
                text: 'No se pudo cargar el último préstamo.',
                icon: 'error',
                confirmButtonColor: '#FC3F3F',
            });
        }
    };

    const handleSearchChange = (e) => {
        const term = e.target.value;
        setSearchTerm(term);
        setCurrentResultIndex(0); // Reset index when search changes
    };

    // Handle keyboard navigation and Enter to add items
    const handleKeyDown = (e) => {
        if (searchResults.length === 0) return;

        switch (e.key) {
            case 'ArrowDown': {
                e.preventDefault();
                setCurrentResultIndex(prev => 
                    prev < searchResults.length - 1 ? prev + 1 : prev
                );
                break;
            }
            case 'ArrowUp': {
                e.preventDefault();
                setCurrentResultIndex(prev => prev > 0 ? prev - 1 : prev);
                break;
            }
            case 'Enter': {
                e.preventDefault();
                const selectedItem = searchResults[currentResultIndex];
                if (selectedItem && selectedItem.disponibles - selectedItem.minimo > 0) {
                    handleAddItem(selectedItem);
                }
                break;
            }
        }
    };

    // Auto-scroll to highlighted item
    useEffect(() => {
        const activeElement = document.querySelector('.search-result-item.active');
        if (activeElement) {
            activeElement.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }
    }, [currentResultIndex]);

    // Handle table keyboard navigation
    useEffect(() => {
        const handleTableKeyDown = (e) => {
            const tableContainer = document.querySelector('.table-container');
            if (!tableContainer) return;

            const isTableFocused = document.activeElement === tableContainer || 
                                 tableContainer.contains(document.activeElement);
            
            if (isTableFocused) {
                switch (e.key) {
                    case 'ArrowDown':
                        e.preventDefault();
                        tableContainer.scrollTop += 30;
                        break;
                    case 'ArrowUp':
                        e.preventDefault();
                        tableContainer.scrollTop -= 30;
                        break;
                    case 'PageDown':
                        e.preventDefault();
                        tableContainer.scrollTop += tableContainer.clientHeight;
                        break;
                    case 'PageUp':
                        e.preventDefault();
                        tableContainer.scrollTop -= tableContainer.clientHeight;
                        break;
                }
            }
        };

        document.addEventListener('keydown', handleTableKeyDown);
        return () => document.removeEventListener('keydown', handleTableKeyDown);
    }, []);

    const toggleEstado = (item, estadoDeseado) => {
        return item.estado === estadoDeseado ? { ...item, estado: 'actual' } : { ...item, estado: estadoDeseado };
    };

    const handleReturnAll = () => {
        setSelectedItems((prevItems) =>
            prevItems.map((item) =>
                item.fecha_entregaFormato // Solo para los elementos con fecha de entrega
                    ? { ...item, cantidadd: item.cantidad, estado: 'finalizado' } // Actualiza `cantidadd` con el valor de `cantidad`
                    : item
            )
        );
    };

    const handleConsumoAll = () => {
        setSelectedItems((prevItems) =>
            prevItems.map((item) =>
                item.fecha_entregaFormato && item.tipo == 'consumible'// Solo para los elementos con fecha de entrega
                    ? toggleEstado(item, 'consumo')
                    : item
            )
        );
    };

    // Marca todos los elementos como 'mora'
    const handleMoraAll = () => {
        setSelectedItems((prevItems) =>
            prevItems.map((item) =>
                item.fecha_entregaFormato
                    ? { ...item, estado: 'mora' }
                    : item
            )
        );
    };

    // Marca todos los elementos como 'dano'
    const handleDanoAll = () => {
        setSelectedItems((prevItems) =>
            prevItems.map((item) =>
                item.fecha_entregaFormato
                    ? { ...item, estado: 'dano' }
                    : item
            )
        );
    };

    const handleCederAll = () => {
        Swal.fire({
            title: 'Ceder préstamo',
            text: 'Ingrese el documento de la persona a quien desea ceder el préstamo:',
            input: 'text',
            inputPlaceholder: 'Documento',
            showCancelButton: true,
            confirmButtonText: 'Ceder',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#007BFF',
            cancelButtonColor: '#FC3F3F',
            preConfirm: (documento_destino) => {
                if (!documento_destino) {
                    Swal.showValidationMessage('Por favor ingrese un documento válido');
                }
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                const documento_destino = result.value;
                
                try {
                    await axiosInstance.post(
                        `${import.meta.env.VITE_API_URL}/prestamos/cederTodos/${idprestamo}`,
                        { documento_destino }
                    );
                    
                    Swal.fire({
                        title: 'Éxito',
                        text: 'Préstamo cedido correctamente',
                        icon: 'success',
                        confirmButtonColor: '#007BFF'
                    }).then(() => {
                        navigate('/inicio');
                    });
                } catch (error) {
                    console.error('Error al ceder:', error); // Para debugging
                    const mensaje = error.response?.data?.mensaje || 
                                   error.response?.data?.message || 
                                   'Error al ceder el préstamo';
                    Swal.fire({
                        title: 'Error',
                        text: mensaje,
                        icon: 'error',
                        confirmButtonColor: '#FC3F3F'
                    });
                }
            }
        });
    };
    
    useEffect(() => {
        const fetchExistingLoan = async () => {
            try {
                setIsLoading(true);
                setError(null);
                const response = await axiosInstance.get(`${import.meta.env.VITE_API_URL}/prestamos/${idprestamo}/elementos`, { documento: idprestamo });
                const { elementos, documento, nombre, grupo } = response.data;
                setDocumento(documento);
                setNombre(nombre);
                setGrupo(grupo);
                setSelectedItems(elementos.map(({ elemento, cantidad, observaciones, fecha_entregaFormato, fecha_devolucionFormato, estado }) => ({
                    idelemento: elemento.idelemento,
                    descripcion: elemento.descripcion,
                    cantidad,
                    cantidadd: 0,
                    observaciones,
                    fecha_entregaFormato,
                    fecha_devolucionFormato,
                    estado,
                    tipo: elemento.tipo,
                    cedido: 0,
                    cantidadCedida: 0,
                    dispoTotal : elemento.disponibles - elemento.minimo
                })));
            } catch (error) {
                console.error('Error al obtener el préstamo existente:', error);
                setError('Error al cargar los datos del préstamo');
            } finally {
                setIsLoading(false);
            }
        };
    
        fetchExistingLoan();
    }, [idprestamo]);

    const handleAddItem = (item) => {
        setSelectedItems((prevItems) => {
            // Verifica si el elemento ya existe en la lista
            const itemExists = prevItems.find((selectedItem) => selectedItem.idelemento === item.idelemento);
            
            if (itemExists) {
                // Si ya existe, incrementa la cantidad
                return prevItems.map((selectedItem) =>
                    selectedItem.idelemento === item.idelemento
                        ? { ...selectedItem, cantidad: selectedItem.cantidad + 1 }
                        : selectedItem
                );
            } else {
                // Si no existe, agrégalo con cantidad 1
                return [...prevItems, { ...item, cantidad: 1, cantidadd: 0, observaciones: '', estado: 'actual', cedido: 0, cantidadCedida: 0 }];
            }
        });
    };

    const handleRemoveItem = (id) => {
        setSelectedItems((prevItems) => prevItems.filter((item) => item.idelemento !== id));
    };

    const handleQuantityChange = (id, newQuantity) => {
        if (newQuantity < 1) return;
        setSelectedItems((prevItems) =>
            prevItems.map((item) =>
                item.idelemento === id ? { ...item, cantidad: newQuantity } : item
            )
        );
    };

    const handleReturnQuantityChange = (id, newQuantity) => {
        setSelectedItems((prevItems) =>
            prevItems.map((item) =>
                item.idelemento === id ? { ...item, cantidadd: newQuantity } : item
            )
        );
    };

    const handleObservacionesChange = (id, newObservaciones) => {
        setSelectedItems((prevItems) =>
            prevItems.map((item) =>
                item.idelemento === id ? { ...item, observaciones: newObservaciones } : item
            )
        );
    };

    const handleEstadoChange = (id, newEstado) => {
        setSelectedItems((prevItems) =>
            prevItems.map((item) =>
                item.idelemento === id ? { ...item, estado: newEstado } : item
            )
        );
    };

    const [updateLoading, setUpdateLoading] = useState(false);

    const handleSubmit = async () => {
        setUpdateLoading(true);
        try {
            let prestamoId = idprestamo;
            
            // Si es una duplicación, NO crear nuevo préstamo, usar el existente
            // Los elementos duplicados se AGREGAN al préstamo actual
            
            const data = { 
                elementos: selectedItems
            };
            
            console.log('Enviando datos:', data); // Para debugging
            
            await axiosInstance.post(`${import.meta.env.VITE_API_URL}/prestamos/addElements/${prestamoId}`, data);
            
            // Resetear bandera de duplicación después de guardar
            if (esDuplicacion) {
                setEsDuplicacion(false);
            }
            
            Swal.fire({
                title: '¡Guardado!',
                text: 'Préstamo actualizado exitosamente.',
                icon: 'success',
                confirmButtonColor: '#007BFF',
            }).then(() => {
                navigate('/inicio');
            });
        } catch (error) {
            console.error('Error al guardar:', error); // Para debugging
            
            const errorMessage = error.response?.data?.mensaje || 
                                error.response?.data?.message || 
                                error.message || 
                                'Hubo un error al guardar el préstamo.';
            
            Swal.fire({
                title: 'Error',
                text: errorMessage,
                icon: 'error',
                confirmButtonColor: '#FC3F3F',
            });
        } finally {
            setUpdateLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="form-container">
                <div className="flex justify-center items-center h-64">
                    <p className="text-lg">Cargando datos del préstamo...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="form-container">
                <div className="flex justify-center items-center h-64">
                    <div className="text-center">
                        <p className="text-lg text-red-600 mb-4">{error}</p>
                        <button 
                            onClick={() => navigate('/inicio')}
                            className="consume-button"
                        >
                            Volver a la lista
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="form-container">
            <h1 className="text-center my-2 mb-8 text-xl font-bold">
                Préstamo Activo de {documento} (Nombre: {nombre} --- Grupo: {grupo})
            </h1>
            <div className="container">
                <div className="search-results-container">
                    <label htmlFor="search" className="block text-neutral-500">
                        Busca el elemento que deseas agregar al préstamo (Presiona Enter para agregar, usa ↑↓ para navegar)
                    </label>
                    <input
                        type="text"
                        id="search"
                        name="search"
                        placeholder="Nombre o ID del elemento"
                        value={searchTerm}
                        onChange={handleSearchChange}
                        onKeyDown={handleKeyDown}
                        className="input-field"
                        autoComplete="off"
                        ref={searchInputRef}
                    />

                    {searchLoading && <p>Cargando...</p>}
                    {searchError && <p>Error: {searchError.message}</p>}

                    <div className="search-results">
                        {searchResults.map((item, index) => (
                            <div 
                                key={item.idelemento} 
                                className={`search-result-item ${index === currentResultIndex ? 'active' : ''} ${item.disponibles - item.minimo <= 0 ? 'disabled' : ''}`}
                                onClick={() => {
                                    if (item.disponibles - item.minimo > 0) {
                                        handleAddItem(item);
                                    }
                                }}
                                style={{
                                    cursor: item.disponibles - item.minimo > 0 ? 'pointer' : 'not-allowed',
                                    opacity: item.disponibles - item.minimo <= 0 ? 0.5 : 1
                                }}
                            >
                                <span className="search-result-text">
                                    {item.descripcion} - <b>Ubicación:</b> {item.ubicacion || 'N/A'} - Disponibles: {item.disponibles - item.minimo}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <div 
                    className="table-container max-h-full overflow-y-auto overflow-x-auto"
                    tabIndex="0"
                    style={{ outline: 'none' }}
                >
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Descripción</th>
                                <th>Ubicación</th>
                                <th>Dispo</th>
                                <th>Cantidad P</th>
                                <th>Fecha</th>
                                <th>Observaciones</th>
                                <th>Cantidad E</th>
                                <th>Estado</th>
                                <th>Enviar</th>
                            </tr>
                        </thead>
                        <tbody>
                            {selectedItems.map((item) => (
                                <tr key={item.idelemento}>
                                    <td>{item.idelemento}</td>
                                    <td>{item.descripcion}</td>
                                    <td>{item.ubicacion || 'N/A'}</td>
                                    <td>{item.dispoTotal}</td>
                                    <td>
                                        <input
                                            className="input"
                                            type="number"
                                            value={item.cantidad}
                                            onChange={(e) => handleQuantityChange(item.idelemento, parseInt(e.target.value) || 0)}
                                            min="1"
                                            max={item.dispoTotal}
                                        />
                                    </td>
                                    <td>{item.fecha_entregaFormato || ''}</td>
                                    <td>
                                        <textarea
                                            className="input"
                                            value={item.observaciones}
                                            onChange={(e) => handleObservacionesChange(item.idelemento, e.target.value)}
                                            placeholder="Observaciones..."
                                        />
                                    </td>
                                    <td>
                                        <input
                                            className="input"
                                            type="number"
                                            value={item.cantidadd || 0}
                                            onChange={(e) => handleReturnQuantityChange(item.idelemento, parseInt(e.target.value) || 0)}
                                            min="0"
                                            max={item.cantidad}
                                            disabled={!item.fecha_entregaFormato}
                                        />
                                    </td>
                                    <td>
                                        <select
                                            className="input"
                                            value={item.estado}
                                            onChange={(e) => handleEstadoChange(item.idelemento, e.target.value)}
                                            disabled={!item.fecha_entregaFormato}
                                        >
                                            <option value="actual">actual</option>
                                            <option value="finalizado">finalizado</option>
                                            <option value="mora">mora</option>
                                            <option value="dano">daño</option>
                                            {item.tipo === 'consumible' && <option value="consumo">consumo</option>}
                                        </select>
                                    </td>
                                    <td>
                                        <button className="delete-button" onClick={() => handleRemoveItem(item.idelemento)}>
                                            ×
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 flex justify-center flex-wrap gap-4">
                    <button
                        type="button"
                        className="consume-button"
                        onClick={handleSubmit}
                        disabled={updateLoading}
                    >
                        {updateLoading ? 'Guardando...' : 'Guardar'}
                    </button>
                    <button
                        type="button"
                        className="consume-button"
                        onClick={handleReturnAll}
                    >
                        Devolver Todo
                    </button>
                    <button
                        type="button"
                        className="consume-button"
                        onClick={handleMoraAll}
                    >
                        Todo a Mora
                    </button>
                    <button
                        type="button"
                        className="consume-button"
                        onClick={handleDanoAll}
                    >
                        Todo a Daño
                    </button>
                    <button
                        type="button"
                        className="consume-button"
                        onClick={handleConsumoAll}
                    >
                        Consumir Todo
                    </button>
                    <button
                        type="button"
                        className="consume-button"
                        onClick={handleCederAll}
                    >
                        Ceder Todo
                    </button>
                    <button
                        type="button"
                        className="consume-button"
                        onClick={handleDuplicar}
                    >
                        Duplicar
                    </button>
                    <button
                        type="button"
                        className="consume-button"
                        onClick={() => navigate('/inicio')}
                    >
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FormAgregarEditarPrestamo;
