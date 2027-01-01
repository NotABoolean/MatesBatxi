from fractions import Fraction as F

import pytest

from solve.formulas import escribe, evalua, separados
from solve.textos import a_html


@pytest.mark.parametrize(
    "formula, vale",
    [("0.1 + 0.2", F(3, 10)), ("p**2 * (1-p)", F(4, 125)), ("C(5, 2)", 10), ("-p", F(-1, 5)), ("p <= 0.2", True), ("7 % 2", 1)],
)
def test_calcula_sin_perder_decimales(formula, vale):
    assert evalua(formula, {"p": F(1, 5)}) == vale


@pytest.mark.parametrize("formula", ["__import__('os')", "p.numerator", "[1][0]", "x", "lambda: 1", "'a'", "open('x')", "C(1, 2, 3)"])
def test_no_ejecuta_nada_que_no_sea_una_cuenta(formula):
    with pytest.raises(ValueError):
        evalua(formula, {"p": F(1, 5)})


@pytest.mark.parametrize(
    "x, forma, sale",
    [(F(1, 5), "", "0.2"), (F(1, 5), "%", "20\u00a0%"), (F(180, 244), "~", "0.738"), (F(441, 10000), "~", "0.0441"), (F(3, 4), "f", "3/4"), (F(244), "", "244"), (F(2623, 100), "0", "26"), (F(1, 3), "4", "0.3333"), (F(3, 4), "=", "= 0.75"), (F(180, 244), "=", "≈ 0.738")],
)
def test_escribe_a_la_espanola(x, forma, sale):
    assert escribe(x, forma) == sale


@pytest.mark.parametrize("x, forma", [(F(1, 3), ""), (F(1, 3), "n"), (F(99999, 100000), "~"), (F(1, 2), "rara")])
def test_prefiere_fallar_a_escribir_algo_falso(x, forma):
    with pytest.raises(ValueError):
        escribe(x, forma)


def test_separados():
    assert separados(F(9, 10), F(74, 100))
    assert not separados(F(75, 100), F(74, 100))
    assert not separados(F(0), F(0))


def test_una_formula_larga_se_puede_partir_en_el_movil():
    sale = a_html("$P(X = 1) = [[p]] [[p|=]]$", {"p": F(1, 4)})
    assert sale.count("<math") == 3  # el = de dentro del paréntesis no corta
    assert sale.count("<wbr>") == 2
    assert '<mo form="infix">' in a_html("$[[p]] + [[p]]$", {"p": F(1, 4)})
    assert "0,25" in sale and "0.25" not in sale


def test_el_texto_no_puede_colar_html():
    assert a_html("<b>[[p]]</b> **ojo**", {"p": F(1, 4)}) == "&lt;b&gt;0,25&lt;/b&gt; <strong>ojo</strong>"


@pytest.mark.parametrize("mentira", ["$[[p]] \\cdot 2 = 0.6$", "$\\frac{3}{4} = 0.7$", "$0.5^{2} \\approx 0.3$", "$P(A) = [[p]] = 0.3$", "$\\binom{4}{2} = 4$"])
def test_no_deja_escribir_una_igualdad_falsa(mentira):
    with pytest.raises(ValueError, match="no es verdad"):
        a_html(mentira, {"p": F(1, 4)})


def test_las_igualdades_verdaderas_pasan():
    a_html(r"$P(X = 2) = \binom{4}{2} \cdot 0.25^{2} \cdot 0.75^{2} [[27/128|=]]$ y $\frac{0.2 \cdot 0.9}{0.244} \approx 0.738$ y $[[p|%]] = 0.25$", {"p": F(1, 4)})
