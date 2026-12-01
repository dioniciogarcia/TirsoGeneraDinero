from tirso import guiones


def test_palabras_por_duracion():
    assert guiones.palabras_objetivo(60, "es") == 168
    assert guiones.palabras_objetivo(600, "en") == 1620
    assert guiones.nombre_duracion(90) == "1,5 min"
    assert guiones.nombre_duracion(30) == "30 s"


def test_ajusta_largo_hasta_la_duracion():
    pedidos = []

    def ia(prompt):
        pedidos.append(prompt)
        n = 50 if len(pedidos) == 1 else 150
        return "**Gancho:** " + " ".join(["palabra"] * n)

    guion = guiones.escribir_guion("Tema", "ciencia", 60, generar=ia)
    assert len(pedidos) == 2 and "Alárgalo" in pedidos[1]
    assert guiones.contar_palabras(guion) == 150 and "*" not in guion and "Gancho" not in guion


def test_error_de_la_ia_no_se_usa_como_guion():
    import pytest

    with pytest.raises(RuntimeError, match="api_key"):
        guiones.escribir_guion("Tema", "ciencia", 60, generar=lambda p: "Error: groq: api_key is not set")


def test_prompt_largo_y_corto():
    largo = guiones.armar_prompt("Tema", "historia", 600, "en")
    assert "bloques" in largo and "English" in largo and "1620" in largo
    assert "compacta" in guiones.armar_prompt("Tema", "historia", 30)
