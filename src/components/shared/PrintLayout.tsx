"use client";

import { formatDateTime, paymentMethodLabel } from "@/lib/utils";
import { formatCents } from "@/lib/money";
import type { PedidoComDetalhes } from "@/types";

interface PrintLayoutProps {
  pedido: PedidoComDetalhes;
}

export function PrintLayout({ pedido }: PrintLayoutProps): React.JSX.Element {
  return (
    <div className="receipt print-only hidden text-black font-mono text-xs">
      {/* Cabeçalho */}
      <div className="text-center font-bold text-sm mb-1">CHURRASQUINHO DO PAULINHO</div>
      <div className="text-center text-xs">Av. das Flores, 123 – Alvorada</div>
      <div className="text-center text-xs">Manaus – AM | (92) 9 9999-9999</div>

      <div className="receipt-divider" />

      <div className="flex justify-between">
        <span>Pedido: #{String(pedido.numero).padStart(3, "0")}</span>
        <span>{formatDateTime(pedido.createdAt)}</span>
      </div>
      <div>Atendente: {pedido.atendente.nome}</div>
      <div>
        Tipo:{" "}
        {pedido.tipo === "BALCAO"
          ? "Balcão"
          : pedido.tipo === "MESA"
            ? `Mesa ${pedido.mesa}`
            : "Delivery"}
      </div>
      {pedido.cliente && <div>Cliente: {pedido.cliente.nome}</div>}

      <div className="receipt-divider" />

      {/* Itens */}
      <div className="font-bold mb-0.5">ITENS</div>
      {pedido.itens.map((item) => (
        <div key={item.id}>
          <div className="flex justify-between">
            <span>
              {item.quantidade}x {item.produto.nome}
            </span>
            <span>{formatCents(item.subtotalCentavos)}</span>
          </div>
          {item.observacao && (
            <div className="pl-3 text-xs italic">obs: {item.observacao}</div>
          )}
        </div>
      ))}

      {pedido.taxaEntregaCentavos > 0 && (
        <div className="flex justify-between">
          <span>Taxa de entrega</span>
          <span>{formatCents(pedido.taxaEntregaCentavos)}</span>
        </div>
      )}

      <div className="receipt-divider" />

      <div className="flex justify-between font-bold">
        <span>TOTAL</span>
        <span>{formatCents(pedido.totalCentavos)}</span>
      </div>

      {/* Pagamentos */}
      <div className="receipt-divider" />
      <div className="font-bold mb-0.5">PAGAMENTO</div>
      {pedido.pagamentos.map((pag) => (
        <div key={pag.id}>
          <div className="flex justify-between">
            <span>{paymentMethodLabel(pag.metodo)}</span>
            <span>{formatCents(pag.valorCentavos)}</span>
          </div>
          {pag.trocoCentavos > 0 && (
            <div className="flex justify-between">
              <span>Troco</span>
              <span>{formatCents(pag.trocoCentavos)}</span>
            </div>
          )}
        </div>
      ))}

      {pedido.observacao && (
        <>
          <div className="receipt-divider" />
          <div className="text-xs">Obs: {pedido.observacao}</div>
        </>
      )}

      <div className="receipt-divider" />
      <div className="text-center text-xs">Obrigado pela preferência!</div>
      <div className="text-center text-xs">Volte sempre ao Churrasquinho do Paulinho</div>
    </div>
  );
}

export function triggerPrint(): void {
  window.print();
}
