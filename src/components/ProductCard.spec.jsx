import { fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProductCard from './ProductCard';

describe('Pruebas Unitarias Componente ProductCard', () => {
  const productoPrueba = {
    id: 1,
    nombre: 'Juego de Prueba',
    precio: 19990,
    categoria: 'Aventura',
    descripcion: 'Descripción de prueba del juego',
    imagen: 'https://picsum.photos/200'
  };

  it('renderiza el nombre del producto y la categoría', () => {
    render(
      <BrowserRouter>
        <ProductCard producto={productoPrueba} />
      </BrowserRouter>
    );

    expect(screen.getByText('Juego de Prueba')).toBeTruthy();
    expect(screen.getByText('Aventura')).toBeTruthy();
  });

  it('muestra el precio formateado', () => {
    render(
      <BrowserRouter>
        <ProductCard producto={productoPrueba} />
      </BrowserRouter>
    );

    expect(screen.getByText('$19.990')).toBeTruthy();
  });

  it('agrega el producto al carrito e informa al usuario', () => {
    localStorage.removeItem('carrito');
    spyOn(window, 'alert');
    render(
      <BrowserRouter>
        <ProductCard producto={productoPrueba} />
      </BrowserRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: '+ Agregar' }));

    expect(JSON.parse(localStorage.getItem('carrito'))).toEqual([
      { ...productoPrueba, cantidad: 1 },
    ]);
    expect(window.alert).toHaveBeenCalledWith('¡Juego de Prueba agregado al carrito!');
  });

  it('incrementa la cantidad si el producto ya está en el carrito', () => {
    localStorage.setItem('carrito', JSON.stringify([{ ...productoPrueba, cantidad: 1 }]));
    spyOn(window, 'alert');
    render(
      <BrowserRouter>
        <ProductCard producto={productoPrueba} />
      </BrowserRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: '+ Agregar' }));

    expect(JSON.parse(localStorage.getItem('carrito'))[0].cantidad).toBe(2);
  });
});